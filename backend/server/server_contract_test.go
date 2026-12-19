package server

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"socialpredict/handlers"
	appruntime "socialpredict/internal/app/runtime"
	"socialpredict/models"
	"socialpredict/models/modelstesting"
)

func TestServerServesOpenAPIDocumentAndSwaggerRedirect(t *testing.T) {
	t.Setenv("JWT_SIGNING_KEY", "test-secret-key")

	db := modelstesting.NewFakeDB(t)
	handler := buildTestHandler(t, db)

	openAPIReq := httptest.NewRequest(http.MethodGet, "/openapi.yaml", nil)
	openAPIRec := httptest.NewRecorder()
	handler.ServeHTTP(openAPIRec, openAPIReq)

	if openAPIRec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d: %s", openAPIRec.Code, openAPIRec.Body.String())
	}
	if got := openAPIRec.Header().Get("Content-Type"); !strings.HasPrefix(got, "application/yaml") {
		t.Fatalf("expected yaml content type, got %q", got)
	}
	if !strings.Contains(openAPIRec.Body.String(), "openapi:") {
		t.Fatalf("expected OpenAPI body, got %q", openAPIRec.Body.String())
	}

	swaggerRedirectReq := httptest.NewRequest(http.MethodGet, "/swagger", nil)
	swaggerRedirectRec := httptest.NewRecorder()
	handler.ServeHTTP(swaggerRedirectRec, swaggerRedirectReq)

	if swaggerRedirectRec.Code != http.StatusMovedPermanently {
		t.Fatalf("expected swagger redirect status 301, got %d", swaggerRedirectRec.Code)
	}
	if location := swaggerRedirectRec.Header().Get("Location"); location != "/swagger/" {
		t.Fatalf("expected redirect to /swagger/, got %q", location)
	}

	swaggerReq := httptest.NewRequest(http.MethodGet, "/swagger/", nil)
	swaggerRec := httptest.NewRecorder()
	handler.ServeHTTP(swaggerRec, swaggerReq)

	if swaggerRec.Code != http.StatusOK {
		t.Fatalf("expected swagger status 200, got %d", swaggerRec.Code)
	}
	if !strings.Contains(swaggerRec.Body.String(), "swagger") {
		t.Fatalf("expected swagger placeholder body, got %q", swaggerRec.Body.String())
	}
	if csp := swaggerRec.Header().Get("Content-Security-Policy"); !strings.Contains(csp, "'unsafe-eval'") {
		t.Fatalf("expected swagger CSP to allow bundled UI runtime, got %q", csp)
	} else if strings.Contains(csp, "upgrade-insecure-requests") {
		t.Fatalf("expected swagger CSP to avoid upgrading localhost HTTP assets, got %q", csp)
	}

	swaggerAssetReq := httptest.NewRequest(http.MethodGet, "/swagger/swagger-ui-bundle.js", nil)
	swaggerAssetRec := httptest.NewRecorder()
	handler.ServeHTTP(swaggerAssetRec, swaggerAssetReq)

	if swaggerAssetRec.Code != http.StatusOK {
		t.Fatalf("expected swagger asset status 200, got %d: %s", swaggerAssetRec.Code, swaggerAssetRec.Body.String())
	}
	if !strings.Contains(swaggerAssetRec.Body.String(), "SwaggerUIBundle") {
		t.Fatalf("expected swagger bundle asset body, got %q", swaggerAssetRec.Body.String())
	}

	for _, path := range []string{"/swagger", "/swagger/"} {
		t.Run("method not allowed "+path, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodPost, path, nil)
			rec := httptest.NewRecorder()
			handler.ServeHTTP(rec, req)

			if rec.Code != http.StatusMethodNotAllowed {
				t.Fatalf("expected swagger POST status 405, got %d: %s", rec.Code, rec.Body.String())
			}
			var response handlers.FailureEnvelope
			if err := json.Unmarshal(rec.Body.Bytes(), &response); err != nil {
				t.Fatalf("decode swagger method failure: %v", err)
			}
			if response.OK || response.Reason != string(handlers.ReasonMethodNotAllowed) {
				t.Fatalf("expected reason %q, got %+v", handlers.ReasonMethodNotAllowed, response)
			}
		})
	}
}

func TestServerAllowsChangePasswordWhenPasswordChangeRequired(t *testing.T) {
	t.Setenv("JWT_SIGNING_KEY", "test-secret-key-for-testing")

	db := modelstesting.NewFakeDB(t)
	user := modelstesting.GenerateUser("mustchange", 1000)
	if err := user.HashPassword("OldPassword123"); err != nil {
		t.Fatalf("hash password: %v", err)
	}
	user.MustChangePassword = true
	if err := db.Create(&user).Error; err != nil {
		t.Fatalf("create user: %v", err)
	}

	handler := buildTestHandler(t, db)
	req := httptest.NewRequest(http.MethodPost, "/v0/changepassword", bytes.NewBufferString(`{"currentPassword":"OldPassword123","newPassword":"NewPassword123"}`))
	req.Header.Set("Authorization", "Bearer "+modelstesting.GenerateValidJWT(user.Username))
	rec := httptest.NewRecorder()

	handler.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d: %s", rec.Code, rec.Body.String())
	}

	var response struct {
		OK     bool `json:"ok"`
		Result struct {
			Message string `json:"message"`
		} `json:"result"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &response); err != nil {
		t.Fatalf("decode change-password response: %v", err)
	}
	if !response.OK || response.Result.Message != "Password changed successfully" {
		t.Fatalf("unexpected response %+v", response)
	}
}

func TestServerBlocksPrivateActionsWhenPasswordChangeRequired(t *testing.T) {
	t.Setenv("JWT_SIGNING_KEY", "test-secret-key-for-testing")

	db := modelstesting.NewFakeDB(t)
	user := modelstesting.GenerateUser("mustchange-action", 1000)
	if err := user.HashPassword("OldPassword123"); err != nil {
		t.Fatalf("hash password: %v", err)
	}
	user.MustChangePassword = true
	if err := db.Create(&user).Error; err != nil {
		t.Fatalf("create user: %v", err)
	}

	handler := buildTestHandler(t, db)
	req := httptest.NewRequest(http.MethodPost, "/v0/bet", bytes.NewBufferString(`{"marketId":1,"outcome":"YES","amount":10}`))
	req.Header.Set("Authorization", "Bearer "+modelstesting.GenerateValidJWT(user.Username))
	rec := httptest.NewRecorder()

	handler.ServeHTTP(rec, req)

	if rec.Code != http.StatusForbidden {
		t.Fatalf("expected status 403, got %d: %s", rec.Code, rec.Body.String())
	}
	assertServerFailureReason(t, rec, handlers.ReasonPasswordChangeRequired)
}

func TestServerSharedMethodNotAllowedFailureEnvelope(t *testing.T) {
	t.Setenv("JWT_SIGNING_KEY", "test-secret-key")

	db := modelstesting.NewFakeDB(t)
	handler := buildTestHandler(t, db)

	tests := []struct {
		method string
		path   string
		allow  string
	}{
		{method: http.MethodPost, path: "/v0/home", allow: http.MethodGet},
		{method: http.MethodPost, path: "/v0/markets/bets/1", allow: http.MethodGet},
		{method: http.MethodPost, path: "/v0/markets/active", allow: http.MethodGet},
		{method: http.MethodPost, path: "/v0/markets/search", allow: http.MethodGet},
		{method: http.MethodPost, path: "/v0/users/alice/financial", allow: http.MethodGet},
		{method: http.MethodPost, path: "/v0/usercredit/alice", allow: http.MethodGet},
		{method: http.MethodPost, path: "/v0/portfolio/alice", allow: http.MethodGet},
		{method: http.MethodGet, path: "/v0/sell", allow: http.MethodPost},
		{method: http.MethodGet, path: "/v0/bet", allow: http.MethodPost},
	}

	for _, tc := range tests {
		t.Run(tc.method+" "+tc.path, func(t *testing.T) {
			req := httptest.NewRequest(tc.method, tc.path, nil)
			rec := httptest.NewRecorder()

			handler.ServeHTTP(rec, req)

			if rec.Code != http.StatusMethodNotAllowed {
				t.Fatalf("expected status 405, got %d: %s", rec.Code, rec.Body.String())
			}
			if allow := rec.Header().Get("Allow"); allow != tc.allow {
				t.Fatalf("expected Allow header %q, got %q", tc.allow, allow)
			}
			assertServerFailureReason(t, rec, handlers.ReasonMethodNotAllowed)
		})
	}
}

func TestServerAllowsHeadForPublicSocialShareImage(t *testing.T) {
	t.Setenv("JWT_SIGNING_KEY", "test-secret-key")

	db := modelstesting.NewFakeDB(t)
	handler := buildTestHandler(t, db)

	req := httptest.NewRequest(http.MethodHead, "/api/v0/content/social-share/image", nil)
	rec := httptest.NewRecorder()

	handler.ServeHTTP(rec, req)

	if rec.Code == http.StatusMethodNotAllowed {
		t.Fatalf("expected HEAD image route to be allowed, got 405: %s", rec.Body.String())
	}
	if rec.Code != http.StatusNotFound {
		t.Fatalf("expected missing image to return 404, got %d: %s", rec.Code, rec.Body.String())
	}
}

func TestServerServesPublicReportingAndContentRoutesWithoutAuth(t *testing.T) {
	t.Setenv("JWT_SIGNING_KEY", "test-secret-key")

	db := modelstesting.NewFakeDB(t)
	seedServerTestData(t, db)

	content := models.HomepageContent{
		Slug:    "home",
		Title:   "Welcome",
		Format:  "html",
		HTML:    "<p>Hello</p>",
		Version: 1,
	}
	if err := db.Create(&content).Error; err != nil {
		t.Fatalf("seed homepage content: %v", err)
	}

	handler := buildTestHandler(t, db)

	tests := []string{
		"/v0/home",
		"/v0/stats",
		"/v0/system/metrics",
		"/v0/global/leaderboard",
		"/v0/content/home",
		"/v0/content/social-share",
	}

	for _, path := range tests {
		t.Run(path, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodGet, path, nil)
			rec := httptest.NewRecorder()

			handler.ServeHTTP(rec, req)

			if rec.Code != http.StatusOK {
				t.Fatalf("expected status 200, got %d: %s", rec.Code, rec.Body.String())
			}

			var response map[string]any
			if err := json.Unmarshal(rec.Body.Bytes(), &response); err != nil {
				t.Fatalf("decode response: %v", err)
			}

			ok, present := response["ok"].(bool)
			if !present || !ok {
				t.Fatalf("expected shared success envelope, got %+v", response)
			}
		})
	}
}

func TestServerReportingVisibilityCanRequireLoginForAggregateRoutes(t *testing.T) {
	t.Setenv("JWT_SIGNING_KEY", "test-secret-key-for-testing")

	db := modelstesting.NewFakeDB(t)
	seedServerTestData(t, db)
	viewer := modelstesting.GenerateUser("reporting_viewer", 1000)
	viewer.MustChangePassword = false
	if err := db.Create(&viewer).Error; err != nil {
		t.Fatalf("seed viewer: %v", err)
	}
	if err := db.Model(&viewer).Update("must_change_password", false).Error; err != nil {
		t.Fatalf("clear viewer password-change flag: %v", err)
	}
	if err := db.Model(&models.ReportingVisibilitySettings{}).
		Where("slug = ?", "default").
		Updates(map[string]any{
			"system_metrics_public":     false,
			"global_leaderboard_public": false,
		}).Error; err != nil {
		t.Fatalf("update reporting visibility settings: %v", err)
	}

	handler := buildTestHandler(t, db)

	for _, path := range []string{"/v0/system/metrics", "/v0/global/leaderboard"} {
		t.Run(path+" anonymous", func(t *testing.T) {
			req := httptest.NewRequest(http.MethodGet, path, nil)
			rec := httptest.NewRecorder()

			handler.ServeHTTP(rec, req)

			if rec.Code != http.StatusUnauthorized {
				t.Fatalf("expected anonymous status 401, got %d: %s", rec.Code, rec.Body.String())
			}
			assertServerFailureReason(t, rec, handlers.ReasonInvalidToken)
		})

		t.Run(path+" authenticated", func(t *testing.T) {
			req := httptest.NewRequest(http.MethodGet, path, nil)
			req.Header.Set("Authorization", "Bearer "+modelstesting.GenerateValidJWT(viewer.Username))
			rec := httptest.NewRecorder()

			handler.ServeHTTP(rec, req)

			if rec.Code != http.StatusOK {
				t.Fatalf("expected authenticated status 200, got %d: %s", rec.Code, rec.Body.String())
			}
		})
	}
}

func TestServerServesPublicMarketShareShell(t *testing.T) {
	t.Setenv("JWT_SIGNING_KEY", "test-secret-key")
	t.Setenv("PUBLIC_BASE_URL", "https://kconfs.com")

	db := modelstesting.NewFakeDB(t)
	seedServerTestData(t, db)

	handler := buildTestHandler(t, db)
	req := httptest.NewRequest(http.MethodGet, "/markets/1", nil)
	rec := httptest.NewRecorder()

	handler.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected share shell status 200, got %d: %s", rec.Code, rec.Body.String())
	}
	if got := rec.Header().Get("Content-Type"); !strings.HasPrefix(got, "text/html") {
		t.Fatalf("expected HTML content type, got %q", got)
	}
	body := rec.Body.String()
	for _, want := range []string{
		`<meta property="og:title"`,
		`<meta property="og:url" content="https://kconfs.com/markets/1" />`,
		`<script type="module" crossorigin src="/assets/index.js"></script>`,
	} {
		if !strings.Contains(body, want) {
			t.Fatalf("share shell missing %q in body:\n%s", want, body)
		}
	}
}

func TestSystemMetricsRouteRemainsApplicationReporting(t *testing.T) {
	t.Setenv("JWT_SIGNING_KEY", "test-secret-key")

	db := modelstesting.NewFakeDB(t)
	seedServerTestData(t, db)

	handler := buildTestHandler(t, db)

	healthReq := httptest.NewRequest(http.MethodGet, "/health", nil)
	healthRec := httptest.NewRecorder()
	handler.ServeHTTP(healthRec, healthReq)

	if healthRec.Code != http.StatusOK {
		t.Fatalf("expected /health status 200, got %d", healthRec.Code)
	}
	if got := healthRec.Header().Get("Content-Type"); got != "text/plain; charset=utf-8" {
		t.Fatalf("expected /health plain-text probe response, got %q", got)
	}
	if body := healthRec.Body.String(); body != "live" {
		t.Fatalf("expected /health body live, got %q", body)
	}

	metricsReq := httptest.NewRequest(http.MethodGet, "/v0/system/metrics", nil)
	metricsRec := httptest.NewRecorder()
	handler.ServeHTTP(metricsRec, metricsReq)

	if metricsRec.Code != http.StatusOK {
		t.Fatalf("expected /v0/system/metrics status 200, got %d: %s", metricsRec.Code, metricsRec.Body.String())
	}
	if got := metricsRec.Header().Get("Content-Type"); got != "application/json" {
		t.Fatalf("expected /v0/system/metrics JSON content type, got %q", got)
	}

	var response handlers.SuccessEnvelope[map[string]any]
	if err := json.Unmarshal(metricsRec.Body.Bytes(), &response); err != nil {
		t.Fatalf("decode /v0/system/metrics response: %v", err)
	}
	if !response.OK {
		t.Fatalf("expected success envelope from /v0/system/metrics, got %+v", response)
	}
	if _, ok := response.Result["moneyCreated"]; !ok {
		t.Fatalf("expected moneyCreated metrics payload, got %+v", response.Result)
	}
}

func TestPublishedOperationalSignalInventory(t *testing.T) {
	t.Setenv("JWT_SIGNING_KEY", "test-secret-key")

	db := modelstesting.NewFakeDB(t)
	readiness := appruntime.NewReadiness()
	handler := buildTestHandlerWithConfig(t, db, modelstesting.GenerateEconomicConfig(), readiness)

	probes := []struct {
		name       string
		path       string
		wantStatus int
		wantBody   string
	}{
		{
			name:       "liveness",
			path:       "/health",
			wantStatus: http.StatusOK,
			wantBody:   "live",
		},
		{
			name:       "readiness before startup completion",
			path:       "/readyz",
			wantStatus: http.StatusServiceUnavailable,
			wantBody:   "not ready",
		},
	}

	for _, tt := range probes {
		t.Run(tt.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodGet, tt.path, nil)
			rec := httptest.NewRecorder()
			handler.ServeHTTP(rec, req)

			if rec.Code != tt.wantStatus {
				t.Fatalf("expected %s status %d, got %d: %s", tt.path, tt.wantStatus, rec.Code, rec.Body.String())
			}
			if got := rec.Header().Get("Content-Type"); got != "text/plain; charset=utf-8" {
				t.Fatalf("expected %s plain-text probe response, got %q", tt.path, got)
			}
			if body := rec.Body.String(); body != tt.wantBody {
				t.Fatalf("expected %s body %q, got %q", tt.path, tt.wantBody, body)
			}
		})
	}

	readiness.MarkReady()

	readyReq := httptest.NewRequest(http.MethodGet, "/readyz", nil)
	readyRec := httptest.NewRecorder()
	handler.ServeHTTP(readyRec, readyReq)

	if readyRec.Code != http.StatusOK {
		t.Fatalf("expected /readyz status 200 after startup completion, got %d: %s", readyRec.Code, readyRec.Body.String())
	}
	if body := readyRec.Body.String(); body != "ready" {
		t.Fatalf("expected /readyz body ready after startup completion, got %q", body)
	}

	methodReq := httptest.NewRequest(http.MethodPost, "/health", nil)
	methodRec := httptest.NewRecorder()
	handler.ServeHTTP(methodRec, methodReq)

	if methodRec.Code != http.StatusMethodNotAllowed {
		t.Fatalf("expected shared method failure status 405, got %d: %s", methodRec.Code, methodRec.Body.String())
	}
	assertServerFailureReason(t, methodRec, handlers.ReasonMethodNotAllowed)
}

func TestReadinessProbePlainTextMigrationState(t *testing.T) {
	t.Setenv("JWT_SIGNING_KEY", "test-secret-key")

	db := modelstesting.NewFakeDB(t)
	readiness := appruntime.NewReadiness()
	handler := buildTestHandlerWithConfig(t, db, modelstesting.GenerateEconomicConfig(), readiness)

	req := httptest.NewRequest(http.MethodGet, "/readyz", nil)
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)

	if rec.Code != http.StatusServiceUnavailable {
		t.Fatalf("expected /readyz status 503 while startup gate is closed, got %d", rec.Code)
	}
	if got := rec.Header().Get("Content-Type"); got != "text/plain; charset=utf-8" {
		t.Fatalf("expected /readyz PlainTextErrorResponse content type, got %q", got)
	}
	if body := rec.Body.String(); body != "not ready" {
		t.Fatalf("expected /readyz PlainTextErrorResponse body not ready, got %q", body)
	}
}

func assertServerFailureReason(t *testing.T, rec *httptest.ResponseRecorder, reason handlers.FailureReason) {
	t.Helper()

	if got := rec.Header().Get("Content-Type"); got != "application/json" {
		t.Fatalf("expected JSON content type, got %q", got)
	}

	var response handlers.FailureEnvelope
	if err := json.Unmarshal(rec.Body.Bytes(), &response); err != nil {
		t.Fatalf("decode failure response: %v", err)
	}
	if response.OK || response.Reason != string(reason) {
		t.Fatalf("expected reason %q, got %+v", reason, response)
	}
}
