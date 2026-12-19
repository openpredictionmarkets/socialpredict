package setup

import (
	_ "embed"
	"fmt"
	"sync"

	"gopkg.in/yaml.v3"
	"socialpredict/logger"
)

//go:embed setup.yaml
var setupYaml []byte

// Source exposes setup asset bytes for explicit configuration seams.
type Source interface {
	Bytes() ([]byte, error)
}

// EmbeddedSource serves the embedded setup asset without exposing package globals to callers.
type EmbeddedSource struct{}

func (EmbeddedSource) Bytes() ([]byte, error) {
	return append([]byte(nil), setupYaml...), nil
}

type MarketCreation struct {
	InitialMarketProbability   float64 `yaml:"initialMarketProbability" json:"initialMarketProbability"`
	InitialMarketSubsidization int64   `yaml:"initialMarketSubsidization" json:"initialMarketSubsidization"`
	InitialMarketYes           int64   `yaml:"initialMarketYes" json:"initialMarketYes"`
	InitialMarketNo            int64   `yaml:"initialMarketNo" json:"initialMarketNo"`
	MinimumFutureHours         float64 `yaml:"minimumFutureHours" json:"minimumFutureHours"`
}

type MarketIncentives struct {
	CreateMarketCost     int64                       `yaml:"createMarketCost" json:"createMarketCost"`
	TraderBonus          int64                       `yaml:"traderBonus" json:"traderBonus"`
	MultipleChoiceBinary MultipleChoiceBinaryMarkets `yaml:"multipleChoiceBinary" json:"multipleChoiceBinary"`
}

type MultipleChoiceBinaryMarkets struct {
	AddAnswerCost             int64 `yaml:"addAnswerCost" json:"addAnswerCost"`
	SoftAnswerReviewThreshold int   `yaml:"softAnswerReviewThreshold" json:"softAnswerReviewThreshold"`
	HardAnswerSafetyCap       int   `yaml:"hardAnswerSafetyCap" json:"hardAnswerSafetyCap"`
}

type User struct {
	InitialAccountBalance int64 `yaml:"initialAccountBalance" json:"initialAccountBalance"`
	MaximumDebtAllowed    int64 `yaml:"maximumDebtAllowed" json:"maximumDebtAllowed"`
}

type BetFees struct {
	InitialBetFee int64 `yaml:"initialBetFee" json:"initialBetFee"`
	BuySharesFee  int64 `yaml:"buySharesFee" json:"buySharesFee"`
	SellSharesFee int64 `yaml:"sellSharesFee" json:"sellSharesFee"`
}

type Betting struct {
	MinimumBet     int64   `yaml:"minimumBet" json:"minimumBet"`
	MaxDustPerSale int64   `yaml:"maxDustPerSale" json:"maxDustPerSale"`
	BetFees        BetFees `yaml:"betFees" json:"betFees"`
}

type Economics struct {
	MarketCreation   MarketCreation   `yaml:"marketcreation" json:"marketcreation"`
	MarketIncentives MarketIncentives `yaml:"marketincentives" json:"marketincentives"`
	User             User             `yaml:"user" json:"user"`
	Betting          Betting          `yaml:"betting" json:"betting"`
}

type FrontendCharts struct {
	SigFigs int `yaml:"sigFigs" json:"sigFigs"`
}

type Frontend struct {
	Charts FrontendCharts `yaml:"charts" json:"charts"`
}

type Moderation struct {
	MarketApprovalRequired      bool `yaml:"marketApprovalRequired" json:"marketApprovalRequired"`
	ModeratorCanTrade           bool `yaml:"moderatorCanTrade" json:"moderatorCanTrade"`
	ModeratorCanTradeOwnMarkets bool `yaml:"moderatorCanTradeOwnMarkets" json:"moderatorCanTradeOwnMarkets"`
	AdminCanYankMarkets         bool `yaml:"adminCanYankMarkets" json:"adminCanYankMarkets"`
}

type Game struct {
	Mode       string     `yaml:"mode" json:"mode"`
	Moderation Moderation `yaml:"moderation" json:"moderation"`
}

type Explanations struct {
	InitialMarketProbability   string `yaml:"initialMarketProbability" json:"initialMarketProbability"`
	InitialMarketSubsidization string `yaml:"initialMarketSubsidization" json:"initialMarketSubsidization"`
	InitialMarketYes           string `yaml:"initialMarketYes" json:"initialMarketYes"`
	InitialMarketNo            string `yaml:"initialMarketNo" json:"initialMarketNo"`
	CreateMarketCost           string `yaml:"createMarketCost" json:"createMarketCost"`
	TraderBonus                string `yaml:"traderBonus" json:"traderBonus"`
	GroupAddAnswerCost         string `yaml:"groupAddAnswerCost" json:"groupAddAnswerCost"`
	GroupSoftAnswerThreshold   string `yaml:"groupSoftAnswerThreshold" json:"groupSoftAnswerThreshold"`
	GroupHardAnswerSafetyCap   string `yaml:"groupHardAnswerSafetyCap" json:"groupHardAnswerSafetyCap"`
	InitialAccountBalance      string `yaml:"initialAccountBalance" json:"initialAccountBalance"`
	MaximumDebtAllowed         string `yaml:"maximumDebtAllowed" json:"maximumDebtAllowed"`
	MinimumBet                 string `yaml:"minimumBet" json:"minimumBet"`
	MaxDustPerSale             string `yaml:"maxDustPerSale" json:"maxDustPerSale"`
	InitialBetFee              string `yaml:"initialBetFee" json:"initialBetFee"`
	BuySharesFee               string `yaml:"buySharesFee" json:"buySharesFee"`
	SellSharesFee              string `yaml:"sellSharesFee" json:"sellSharesFee"`
}

type EconomicConfig struct {
	Economics    Economics    `yaml:"economics" json:"economics"`
	Frontend     Frontend     `yaml:"frontend" json:"frontend"`
	Game         Game         `yaml:"game" json:"game"`
	Explanations Explanations `yaml:"explanations" json:"explanations"`
}

// Clone returns a defensive copy of the legacy startup snapshot.
func (cfg *EconomicConfig) Clone() *EconomicConfig {
	if cfg == nil {
		return &EconomicConfig{}
	}

	cfgCopy := *cfg
	return &cfgCopy
}

var economicConfig *EconomicConfig

const (
	minChartSigFigs     = 2
	maxChartSigFigs     = 9
	defaultChartSigFigs = 4
)

var legacyLoadState struct {
	once sync.Once
	err  error
}

// ParseEconomicConfig decodes the setup asset into the legacy config shape.
func ParseEconomicConfig(data []byte) (*EconomicConfig, error) {
	cfg := &EconomicConfig{}
	if len(data) == 0 {
		return normalizeEconomicConfig(cfg), nil
	}
	if err := yaml.Unmarshal(data, cfg); err != nil {
		return nil, err
	}
	return normalizeEconomicConfig(cfg), nil
}

func normalizeEconomicConfig(cfg *EconomicConfig) *EconomicConfig {
	if cfg == nil {
		cfg = &EconomicConfig{}
	}
	if cfg.Game.Mode == "" {
		cfg.Game.Mode = "moderator"
	}
	if cfg.Game.Moderation == (Moderation{}) {
		cfg.Game.Moderation = Moderation{
			MarketApprovalRequired:      true,
			ModeratorCanTrade:           true,
			ModeratorCanTradeOwnMarkets: false,
			AdminCanYankMarkets:         true,
		}
	}
	return cfg
}

// LoadEconomicConfigFromSource loads the legacy config explicitly from the provided asset source.
func LoadEconomicConfigFromSource(source Source) (*EconomicConfig, error) {
	if source == nil {
		return nil, fmt.Errorf("setup source is nil")
	}

	data, err := source.Bytes()
	if err != nil {
		return nil, err
	}

	return ParseEconomicConfig(data)
}

// LoadEconomicsConfig validates the embedded config once and returns a defensive copy.
func LoadEconomicsConfig() (*EconomicConfig, error) {
	legacyLoadState.once.Do(func() {
		economicConfig, legacyLoadState.err = LoadEconomicConfigFromSource(EmbeddedSource{})
	})
	if legacyLoadState.err != nil {
		return nil, legacyLoadState.err
	}
	return economicConfig.Clone(), nil
}

// EconConfigLoader allows functions to use this type as a parameter to load an EconomicConfig Dependency
type EconConfigLoader func() *EconomicConfig

// EconomicsConfig returns a defensive copy of the startup-loaded economics snapshot.
func EconomicsConfig() *EconomicConfig {
	cfg, err := LoadEconomicsConfig()
	if err != nil {
		logger.LogError("Setup", "EconomicsConfig", err)
		panic("failed to load economic configuration")
	}
	return cfg
}

// ChartSigFigs returns a clamped significant figures value for chart formatting.
func ChartSigFigs() int {
	cfg := EconomicsConfig()

	sigFigs := cfg.Frontend.Charts.SigFigs
	if sigFigs == 0 {
		sigFigs = defaultChartSigFigs
	}

	if sigFigs < minChartSigFigs {
		return minChartSigFigs
	}
	if sigFigs > maxChartSigFigs {
		return maxChartSigFigs
	}
	return sigFigs
}
