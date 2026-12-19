package config

import (
	"errors"
	"testing"

	"socialpredict/setup"
)

func TestNewServiceLoadsCurrentConfig(t *testing.T) {
	cfg := &AppConfig{
		Economics: Economics{
			User: User{MaximumDebtAllowed: 500},
		},
		Frontend: Frontend{
			Charts: FrontendCharts{SigFigs: 7},
		},
	}

	svc, err := NewService(LoaderFunc(func() (*AppConfig, error) {
		return cfg, nil
	}))
	if err != nil {
		t.Fatalf("NewService returned error: %v", err)
	}

	current := svc.Current()
	if current == cfg {
		t.Fatalf("Current should return a defensive copy")
	}
	if got := current.Economics.User.MaximumDebtAllowed; got != 500 {
		t.Fatalf("Current returned wrong maximum debt: got %d", got)
	}
	if got := svc.Economics().User.MaximumDebtAllowed; got != 500 {
		t.Fatalf("Economics returned wrong maximum debt: got %d", got)
	}
	if got := svc.ChartSigFigs(); got != 7 {
		t.Fatalf("ChartSigFigs returned %d, want 7", got)
	}
	if got := svc.Game().Mode; got != GameModeModerator {
		t.Fatalf("Game mode = %q, want %q", got, GameModeModerator)
	}
}

func TestNewStaticServiceClonesInputSnapshot(t *testing.T) {
	cfg := &AppConfig{
		Economics: Economics{
			User: User{MaximumDebtAllowed: 500},
		},
	}

	svc := NewStaticService(cfg)
	cfg.Economics.User.MaximumDebtAllowed = 999

	if got := svc.Economics().User.MaximumDebtAllowed; got != 500 {
		t.Fatalf("Economics returned %d after source mutation, want frozen 500", got)
	}
}

func TestCurrentReturnsDefensiveCopy(t *testing.T) {
	svc := NewStaticService(&AppConfig{
		Economics: Economics{
			User: User{MaximumDebtAllowed: 500},
		},
	})

	current := svc.Current()
	current.Economics.User.MaximumDebtAllowed = 999

	if got := svc.Economics().User.MaximumDebtAllowed; got != 500 {
		t.Fatalf("Economics returned %d after Current mutation, want frozen 500", got)
	}
}

func TestEconomicsReturnsDetachedValue(t *testing.T) {
	svc := NewStaticService(&AppConfig{
		Economics: Economics{
			User: User{MaximumDebtAllowed: 500},
		},
	})

	economics := svc.Economics()
	economics.User.MaximumDebtAllowed = 999

	if got := svc.Economics().User.MaximumDebtAllowed; got != 500 {
		t.Fatalf("Economics returned %d after accessor mutation, want frozen 500", got)
	}
}

func TestFrontendReturnsDetachedValue(t *testing.T) {
	svc := NewStaticService(&AppConfig{
		Frontend: Frontend{
			Charts: FrontendCharts{SigFigs: 7},
		},
	})

	frontend := svc.Frontend()
	frontend.Charts.SigFigs = 3

	if got := svc.ChartSigFigs(); got != 7 {
		t.Fatalf("ChartSigFigs returned %d after frontend mutation, want frozen 7", got)
	}
}

func TestGameReturnsDefaultModeratorMode(t *testing.T) {
	svc := NewStaticService(&AppConfig{})

	game := svc.Game()
	if game.Mode != GameModeModerator {
		t.Fatalf("Game mode = %q, want %q", game.Mode, GameModeModerator)
	}
	if !game.Moderation.MarketApprovalRequired {
		t.Fatalf("expected default moderator markets to require approval")
	}
	if !game.Moderation.ModeratorCanTrade {
		t.Fatalf("expected default moderatorCanTrade to be true")
	}
	if game.Moderation.ModeratorCanTradeOwnMarkets {
		t.Fatalf("expected default moderatorCanTradeOwnMarkets to be false")
	}
	if !game.Moderation.AdminCanYankMarkets {
		t.Fatalf("expected default adminCanYankMarkets to be true")
	}
}

func TestGameReturnsDetachedValue(t *testing.T) {
	svc := NewStaticService(&AppConfig{
		Game: Game{
			Mode: GameModeModerator,
			Moderation: Moderation{
				MarketApprovalRequired:      true,
				ModeratorCanTrade:           true,
				ModeratorCanTradeOwnMarkets: false,
				AdminCanYankMarkets:         true,
			},
		},
	})

	game := svc.Game()
	game.Mode = GameModeOpen

	if got := svc.Game().Mode; got != GameModeModerator {
		t.Fatalf("Game mode returned %q after accessor mutation, want frozen moderator", got)
	}
}

func TestDecodeYAMLParsesModeratorGamePolicy(t *testing.T) {
	cfg, err := decodeYAML([]byte(`
game:
  mode: moderator
  moderation:
    marketApprovalRequired: true
    moderatorCanTrade: true
    moderatorCanTradeOwnMarkets: false
    adminCanYankMarkets: true
`))
	if err != nil {
		t.Fatalf("decodeYAML returned error: %v", err)
	}

	if cfg.Game.Mode != GameModeModerator {
		t.Fatalf("Game mode = %q, want moderator", cfg.Game.Mode)
	}
	if !cfg.Game.Moderation.MarketApprovalRequired {
		t.Fatalf("expected marketApprovalRequired true")
	}
	if cfg.Game.Moderation.ModeratorCanTradeOwnMarkets {
		t.Fatalf("expected moderatorCanTradeOwnMarkets false")
	}
}

func TestDecodeYAMLParsesExplanationsAndReturnsDetachedValues(t *testing.T) {
	cfg, err := decodeYAML([]byte(`
explanations:
  minimumBet: "Custom minimum trade size"
  sellSharesFee: "Custom sell fee explanation"
`))
	if err != nil {
		t.Fatalf("decodeYAML returned error: %v", err)
	}

	svc := NewStaticService(cfg)
	explanations := svc.Explanations()
	if explanations.MinimumBet != "Custom minimum trade size" {
		t.Fatalf("MinimumBet explanation = %q, want custom value", explanations.MinimumBet)
	}
	if explanations.SellSharesFee != "Custom sell fee explanation" {
		t.Fatalf("SellSharesFee explanation = %q, want custom value", explanations.SellSharesFee)
	}

	explanations.MinimumBet = "Mutated"
	if got := svc.Explanations().MinimumBet; got != "Custom minimum trade size" {
		t.Fatalf("Explanations returned %q after accessor mutation, want frozen value", got)
	}

	roundTrip := FromSetup(svc.Current().ToSetup())
	if roundTrip.Explanations != svc.Explanations() {
		t.Fatalf("FromSetup(ToSetup()) explanations = %+v, want %+v", roundTrip.Explanations, svc.Explanations())
	}
}
func TestNewServicePropagatesLoaderError(t *testing.T) {
	wantErr := errors.New("boom")

	svc, err := NewService(LoaderFunc(func() (*AppConfig, error) {
		return nil, wantErr
	}))
	if !errors.Is(err, wantErr) {
		t.Fatalf("NewService error = %v, want %v", err, wantErr)
	}
	if svc != nil {
		t.Fatalf("expected nil service on loader error")
	}
}

func TestClampChartSigFigs(t *testing.T) {
	tests := []struct {
		name     string
		frontend Frontend
		want     int
	}{
		{name: "defaults zero", frontend: Frontend{}, want: 4},
		{
			name: "clamps low",
			frontend: Frontend{
				Charts: FrontendCharts{SigFigs: 1},
			},
			want: 2,
		},
		{
			name: "clamps high",
			frontend: Frontend{
				Charts: FrontendCharts{SigFigs: 99},
			},
			want: 9,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := ClampChartSigFigs(tt.frontend); got != tt.want {
				t.Fatalf("ClampChartSigFigs() = %d, want %d", got, tt.want)
			}
		})
	}
}

func TestSetupCompatibilityTranslation(t *testing.T) {
	legacy := &setup.EconomicConfig{
		Economics: setup.Economics{
			MarketCreation: setup.MarketCreation{
				InitialMarketProbability:   0.42,
				InitialMarketSubsidization: 250,
				InitialMarketYes:           5,
				InitialMarketNo:            7,
				MinimumFutureHours:         24,
			},
			MarketIncentives: setup.MarketIncentives{
				CreateMarketCost: 15,
				TraderBonus:      20,
				MultipleChoiceBinary: setup.MultipleChoiceBinaryMarkets{
					AddAnswerCost:             3,
					SoftAnswerReviewThreshold: 11,
					HardAnswerSafetyCap:       40,
				},
			},
			User: setup.User{
				InitialAccountBalance: 900,
				MaximumDebtAllowed:    300,
			},
			Betting: setup.Betting{
				MinimumBet:     10,
				MaxDustPerSale: 3,
				BetFees: setup.BetFees{
					InitialBetFee: 1,
					BuySharesFee:  2,
					SellSharesFee: 4,
				},
			},
		},
		Frontend: setup.Frontend{
			Charts: setup.FrontendCharts{SigFigs: 6},
		},
		Game: setup.Game{
			Mode: GameModeModerator,
			Moderation: setup.Moderation{
				MarketApprovalRequired:      true,
				ModeratorCanTrade:           true,
				ModeratorCanTradeOwnMarkets: false,
				AdminCanYankMarkets:         true,
			},
		},
	}

	owned := FromSetup(legacy)
	if owned.Economics.User.InitialAccountBalance != 900 {
		t.Fatalf("owned initial account balance = %d, want 900", owned.Economics.User.InitialAccountBalance)
	}
	if owned.Frontend.Charts.SigFigs != 6 {
		t.Fatalf("owned sig figs = %d, want 6", owned.Frontend.Charts.SigFigs)
	}
	if owned.Game.Mode != GameModeModerator {
		t.Fatalf("owned game mode = %q, want moderator", owned.Game.Mode)
	}
	if owned.Economics.MarketIncentives.MultipleChoiceBinary.AddAnswerCost != 3 {
		t.Fatalf("owned add answer cost = %d, want 3", owned.Economics.MarketIncentives.MultipleChoiceBinary.AddAnswerCost)
	}

	roundTrip := owned.ToSetup()
	if roundTrip.Economics.MarketIncentives.TraderBonus != 20 {
		t.Fatalf("round trip trader bonus = %d, want 20", roundTrip.Economics.MarketIncentives.TraderBonus)
	}
	if roundTrip.Economics.Betting.BetFees.SellSharesFee != 4 {
		t.Fatalf("round trip sell shares fee = %d, want 4", roundTrip.Economics.Betting.BetFees.SellSharesFee)
	}
	if roundTrip.Economics.MarketIncentives.MultipleChoiceBinary.HardAnswerSafetyCap != 40 {
		t.Fatalf("round trip hard answer safety cap = %d, want 40", roundTrip.Economics.MarketIncentives.MultipleChoiceBinary.HardAnswerSafetyCap)
	}
	if roundTrip.Game.Mode != GameModeModerator {
		t.Fatalf("round trip game mode = %q, want moderator", roundTrip.Game.Mode)
	}
}

func TestNewStaticServiceClonesLegacySnapshot(t *testing.T) {
	legacy := &setup.EconomicConfig{
		Economics: setup.Economics{
			User: setup.User{
				MaximumDebtAllowed: 300,
			},
		},
	}

	svc := NewStaticService(legacy)
	legacy.Economics.User.MaximumDebtAllowed = 700

	if got := svc.Economics().User.MaximumDebtAllowed; got != 300 {
		t.Fatalf("Economics returned %d after legacy mutation, want frozen 300", got)
	}
}
