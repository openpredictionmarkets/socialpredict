package handlers

import "net/http"

func HomeHandler(w http.ResponseWriter, r *http.Request) {
	if err := WriteResult(w, http.StatusOK, map[string]string{
		"message": "Data From the Backend!",
	}); err != nil {
		_ = WriteFailure(w, http.StatusInternalServerError, ReasonInternalError)
	}
}
