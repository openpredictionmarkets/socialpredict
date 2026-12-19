package setup

import (
	"reflect"
	"strings"
	"sync"
	"testing"
)

type staticSource []byte

func (s staticSource) Bytes() ([]byte, error) {
	return append([]byte(nil), s...), nil
}

func resetLegacyLoadState() {
	economicConfig = nil
	legacyLoadState = struct {
		once sync.Once
		err  error
	}{}
}

func TestEmbeddedSourceDoesNotInitializeLegacySingleton(t *testing.T) {
	resetLegacyLoadState()

	data, err := (EmbeddedSource{}).Bytes()
	if err != nil {
		t.Fatalf("unexpected embedded source error: %v", err)
	}
	if len(data) == 0 {
		t.Fatalf("expected embedded setup source bytes")
	}
	if economicConfig != nil {
		t.Fatalf("expected embedded source access to avoid legacy singleton initialization")
	}
}

func TestLoadEconomicConfigFromSource(t *testing.T) {
	cfg, err := LoadEconomicConfigFromSource(staticSource(`
economics:
  user:
    maximumDebtAllowed: 123
frontend:
  charts:
    sigFigs: 5
`))
	if err != nil {
		t.Fatalf("unexpected error loading explicit source: %v", err)
	}
	if cfg.Economics.User.MaximumDebtAllowed != 123 {
		t.Fatalf("maximum debt = %d, want 123", cfg.Economics.User.MaximumDebtAllowed)
	}
	if cfg.Frontend.Charts.SigFigs != 5 {
		t.Fatalf("sig figs = %d, want 5", cfg.Frontend.Charts.SigFigs)
	}
	if cfg.Game.Mode != "moderator" {
		t.Fatalf("game mode = %q, want moderator", cfg.Game.Mode)
	}
	if !cfg.Game.Moderation.MarketApprovalRequired {
		t.Fatalf("expected default market approval requirement")
	}
}

func TestParseEconomicConfigParsesGamePolicy(t *testing.T) {
	cfg, err := ParseEconomicConfig([]byte(`
game:
  mode: moderator
  moderation:
    marketApprovalRequired: true
    moderatorCanTrade: true
    moderatorCanTradeOwnMarkets: false
    adminCanYankMarkets: true
`))
	if err != nil {
		t.Fatalf("ParseEconomicConfig returned error: %v", err)
	}
	if cfg.Game.Mode != "moderator" {
		t.Fatalf("game mode = %q, want moderator", cfg.Game.Mode)
	}
	if !cfg.Game.Moderation.AdminCanYankMarkets {
		t.Fatalf("expected adminCanYankMarkets true")
	}
}

func TestParseEconomicConfigParsesMultipleChoiceBinaryPolicy(t *testing.T) {
	cfg, err := ParseEconomicConfig([]byte(`
economics:
  marketincentives:
    createMarketCost: 10
    multipleChoiceBinary:
      addAnswerCost: 2
      softAnswerReviewThreshold: 12
      hardAnswerSafetyCap: 50
`))
	if err != nil {
		t.Fatalf("ParseEconomicConfig returned error: %v", err)
	}
	policy := cfg.Economics.MarketIncentives.MultipleChoiceBinary
	if policy.AddAnswerCost != 2 || policy.SoftAnswerReviewThreshold != 12 || policy.HardAnswerSafetyCap != 50 {
		t.Fatalf("unexpected multiple choice policy: %+v", policy)
	}
}

func TestEmbeddedSetupYAMLDefinesAllExplanations(t *testing.T) {
	cfg, err := LoadEconomicConfigFromSource(EmbeddedSource{})
	if err != nil {
		t.Fatalf("LoadEconomicConfigFromSource(EmbeddedSource{}) returned error: %v", err)
	}

	val := reflect.ValueOf(cfg.Explanations)
	typ := val.Type()
	for i := 0; i < val.NumField(); i++ {
		field := typ.Field(i)
		got := strings.TrimSpace(val.Field(i).String())
		if got == "" {
			t.Errorf("embedded setup.yaml missing non-empty explanation for %s (yaml:%q)", field.Name, field.Tag.Get("yaml"))
		}
	}
}

func TestLoadEconomicsConfigSingleton(t *testing.T) {
	resetLegacyLoadState()

	cfg1, err := LoadEconomicsConfig()
	if err != nil {
		t.Fatalf("unexpected error loading config: %v", err)
	}
	if cfg1 == nil {
		t.Fatalf("expected non-nil config")
	}

	cfg2, err := LoadEconomicsConfig()
	if err != nil {
		t.Fatalf("unexpected error on second load: %v", err)
	}

	if economicConfig == nil {
		t.Fatalf("expected cached startup config to be initialized")
	}
	if cfg1 == cfg2 {
		t.Fatalf("expected LoadEconomicsConfig to return defensive copies")
	}
	if cfg1 == economicConfig || cfg2 == economicConfig {
		t.Fatalf("expected callers to receive detached copies of the cached startup snapshot")
	}
	if cfg1.Economics.User.MaximumDebtAllowed <= 0 {
		t.Fatalf("expected maximum debt to be populated, got %d", cfg1.Economics.User.MaximumDebtAllowed)
	}
	cfg1.Economics.User.MaximumDebtAllowed = 999

	cfg3, err := LoadEconomicsConfig()
	if err != nil {
		t.Fatalf("unexpected error on third load: %v", err)
	}
	if cfg3.Economics.User.MaximumDebtAllowed == 999 {
		t.Fatalf("mutating a returned config copy must not alter the cached startup snapshot")
	}

	if EconomicsConfig() == economicConfig {
		t.Fatalf("EconomicsConfig should return a defensive copy")
	}
}

func TestChartSigFigsUsesStartupSnapshot(t *testing.T) {
	resetLegacyLoadState()

	cfg, err := LoadEconomicsConfig()
	if err != nil {
		t.Fatalf("unexpected error loading config: %v", err)
	}
	cfg.Frontend.Charts.SigFigs = 99
	if got := ChartSigFigs(); got != 2 {
		t.Fatalf("expected embedded startup sig figs 2, got %d", got)
	}
	reloaded, err := LoadEconomicsConfig()
	if err != nil {
		t.Fatalf("unexpected error reloading config: %v", err)
	}
	if reloaded.Frontend.Charts.SigFigs == 99 {
		t.Fatalf("mutating a returned config copy must not affect subsequent reads")
	}
}
