// Response shapes of the SocialPredict backend, as served on /v0. Taken from the Go response structs
// (an `omitempty` tag makes a field optional) and checked against live responses. Timestamps are ISO strings.

// --- Envelope and errors -------------------------------------------------------------------------

export interface SuccessEnvelope<T> {
  ok: true;
  result: T;
}

export interface FailureEnvelope {
  ok: false;
  reason: string;
  message?: string;
  details?: Record<string, unknown>;
}

// httpClient decorates a plain Error with these when the response is not ok.
export interface ApiError extends Error {
  status?: number;
  retryAfter?: number;
  reason?: string;
  details?: Record<string, unknown> | null;
  payload?: unknown;
}

// --- Markets -------------------------------------------------------------------------------------

export type Outcome = 'YES' | 'NO';

export interface MarketTag {
  id: number;
  slug: string;
  displayName: string;
  description?: string;
  colorKey?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminMarketTag extends MarketTag {
  createdBy?: string;
}

export interface MarketTagsResponse {
  tags: MarketTag[];
  total: number;
}

export interface AdminMarketTagsResponse {
  tags: AdminMarketTag[];
  total: number;
}

export interface Creator {
  username: string;
  personalEmoji: string;
  displayname?: string;
}

// A child market's link back to its group.
export interface MarketGroupLink {
  id: number;
  questionTitle: string;
  description?: string;
  groupType: string;
  lifecycleStatus: string;
  status: string;
  answerLabel?: string;
  displayOrder?: number;
  answerCount: number;
  proposalCost?: number;
  creatorUsername?: string;
  stewardUsername?: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  resolutionDateTime: string;
  createdAt: string;
  updatedAt: string;
}

export interface MarketGroupChildResolution {
  marketId: number;
  answerLabel: string;
  isResolved: boolean;
  resolutionResult: string;
}

export interface Market {
  id: number;
  questionTitle: string;
  description: string;
  outcomeType: string;
  resolutionDateTime: string;
  creatorUsername: string;
  stewardUsername: string;
  yesLabel: string;
  noLabel: string;
  status: string;
  lifecycleStatus?: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  proposalCost?: number;
  isResolved: boolean;
  resolutionResult: string;
  createdAt: string;
  updatedAt: string;
  tags?: MarketTag[];
  marketGroup?: MarketGroupLink;
  isMarketGroup?: boolean;
  childMarkets?: Market[];
  isMarketGroupAggregate?: boolean;
  groupChildMarketIds?: number[];
  groupChildResolutions?: MarketGroupChildResolution[];
}

// One row of the markets list, search results and group answers.
export interface MarketOverview {
  market: Market;
  creator: Creator | null;
  lastProbability: number;
  numUsers: number;
  totalVolume: number;
  marketDust: number;
}

export interface ListMarketsResponse {
  markets: MarketOverview[];
  total: number;
}

export interface SearchMarketsResponse {
  primaryResults: MarketOverview[];
  fallbackResults: MarketOverview[];
  query: string;
  primaryStatus: string;
  primaryCount: number;
  fallbackCount: number;
  totalCount: number;
  fallbackUsed: boolean;
}

// POST /v0/markets (enveloped); the tags it may echo back are not read.
export interface CreateMarketResponse {
  id: number;
  questionTitle: string;
  description: string;
  outcomeType: string;
  resolutionDateTime: string;
  creatorUsername: string;
  stewardUsername: string;
  yesLabel: string;
  noLabel: string;
  status: string;
  lifecycleStatus?: string;
  proposalCost?: number;
  createdAt: string;
}

// The market as GET /v0/markets/:id and the summary read model return it.
export interface PublicMarket {
  id: number;
  questionTitle: string;
  description: string;
  outcomeType: string;
  resolutionDateTime: string;
  finalResolutionDateTime: string;
  utcOffset: number;
  isResolved: boolean;
  resolutionResult: string;
  initialProbability: number;
  creatorUsername: string;
  stewardUsername: string;
  createdAt: string;
  yesLabel: string;
  noLabel: string;
  tags?: MarketTag[];
  marketGroup?: MarketGroupLink;
}

export interface ProbabilityChange {
  probability: number;
  timestamp: string;
}

export interface MarketDescriptionAmendment {
  id: number;
  marketId: number;
  marketTitle?: string;
  marketDescription?: string;
  marketGroup?: MarketGroupLink;
  version: number;
  body: string;
  bodyFormat: string;
  status: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  submitReason?: string;
  previousApprovedAmendments?: MarketDescriptionAmendment[];
}

export interface Freshness {
  generatedAt: string;
  source: string;
  targetFreshnessSeconds: number;
  transactionSafeRead: boolean;
  isStale: boolean;
  staleReason?: string;
  markedStaleAt?: string;
}

export interface MarketDetails {
  market: PublicMarket;
  creator: Creator | null;
  probabilityChanges: ProbabilityChange[];
  numUsers: number;
  totalVolume: number;
  marketDust: number;
  // A nil Go slice: the discovery read model's pinned details send null.
  descriptionAmendments: MarketDescriptionAmendment[] | null;
}

// GET /v0/read/markets/:id/summary (enveloped): the details plus read-model freshness, without amendments.
export interface MarketSummary extends Omit<MarketDetails, 'descriptionAmendments'> {
  freshness: Freshness;
}

// --- Market groups -------------------------------------------------------------------------------

export interface MarketGroup {
  id: number;
  questionTitle: string;
  description: string;
  groupType: string;
  probabilityPolicy: string;
  resolutionPolicy: string;
  lifecycleStatus: string;
  status: string;
  proposalCost: number;
  creatorUsername: string;
  stewardUsername: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  resolutionDateTime: string;
  autoApproveAnswerAdditions: boolean;
  createdAt: string;
  updatedAt: string;
  answerCount: number;
}

export interface MarketGroupAnswer {
  id: number;
  groupId: number;
  marketId: number;
  answerLabel: string;
  displayOrder: number;
  market?: MarketOverview;
  probabilityChanges?: ProbabilityChange[];
  descriptionAmendments?: MarketDescriptionAmendment[];
}

export interface MarketGroupDetails {
  group: MarketGroup;
  creator: Creator | null;
  answers: MarketGroupAnswer[];
}

export interface MarketGroupAnswerAddition {
  id: number;
  groupId: number;
  marketId?: number;
  groupTitle?: string;
  answerLabel: string;
  status: string;
  proposedBy: string;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  additionCost: number;
  createdAt: string;
  updatedAt: string;
  marketGroup?: MarketGroup;
}

export interface MarketGroupAnswerAdditionsResponse {
  additions: MarketGroupAnswerAddition[];
  total: number;
  limit?: number;
  offset?: number;
}

// --- Trading -------------------------------------------------------------------------------------

export interface PlaceBetResponse {
  username: string;
  marketId: number;
  amount: number;
  outcome: Outcome;
  placedAt: string;
}

export interface SellResponse {
  username: string;
  marketId: number;
  sharesSold: number;
  saleValue: number;
  dust: number;
  netProceeds: number;
  outcome: Outcome;
  transactionAt: string;
}

export interface SellQuote {
  username: string;
  marketId: number;
  outcome: Outcome;
  requestedCredits: number;
  sharesSold: number;
  saleValue: number;
  dust: number;
  netProceeds: number;
  maxDust: number;
  valuePerShare: number;
  dustCapCoverage: number;
  allowed: boolean;
  suggestedAmounts: number[] | null;
  message: string;
  quotedAt: string;
  dustCapExceeded: boolean;
  dustCapExceededBy: number;
}

// GET /v0/userposition/:id (enveloped). The core fields keep the Go struct's capitalised names.
// The `details` of a failed sale projection (the sell and sell-quote endpoints).
export interface SaleProjectionDetails {
  outcome: string;
  requestedCredits: number;
  positionValue: number;
  positionOutcomeShares: number;
  nominalUnlockedValue: number;
  nominalUnlockedOutcomeShares: number;
  projectedPositionValue: number;
  projectedOutcomeShares: number;
  executableSaleValue: number;
  hint: string;
}

export interface UserPosition {
  Username: string;
  MarketID: number;
  YesSharesOwned: number;
  NoSharesOwned: number;
  Value: number;
  TotalSpent: number;
  TotalSpentInPlay: number;
  IsResolved: boolean;
  ResolutionResult: string;
  yesSellableShares: number;
  noSellableShares: number;
  yesSellableValue: number;
  noSellableValue: number;
}

// --- Setup ---------------------------------------------------------------------------------------

export interface BetFees {
  initialBetFee: number;
  buySharesFee: number;
  sellSharesFee: number;
}

export interface MultipleChoiceBinarySetup {
  addAnswerCost: number;
  softAnswerReviewThreshold: number;
  hardAnswerSafetyCap: number;
}

export interface Setup {
  marketcreation: {
    initialMarketProbability: number;
    initialMarketSubsidization: number;
    initialMarketYes: number;
    initialMarketNo: number;
    minimumFutureHours: number;
  };
  marketincentives: {
    createMarketCost: number;
    traderBonus: number;
    multipleChoiceBinary: MultipleChoiceBinarySetup;
  };
  user: {
    initialAccountBalance: number;
    maximumDebtAllowed: number;
  };
  betting: {
    minimumBet: number;
    maxDustPerSale: number;
    betFees: BetFees;
  };
}

export interface FrontendSetup {
  charts: { sigFigs: number };
  game: { mode: string };
  marketGroups: { multipleChoiceBinary: MultipleChoiceBinarySetup };
}

// --- Users ---------------------------------------------------------------------------------------

// GET /v0/userinfo/:username, a user's public profile.
// Sent only when set (omitempty), spelled as the backend spells them.
export interface PersonalLinkFields {
  personalink1?: string;
  personalink2?: string;
  personalink3?: string;
  personalink4?: string;
}

export interface UserInfo extends PersonalLinkFields {
  username: string;
  displayname: string;
  usertype: string;
  initialAccountBalance: number;
  accountBalance: number;
  personalEmoji: string;
  description: string;
}

export interface LoginResponse {
  token: string;
  username: string;
  usertype: string;
  moderatorStatus: string;
  mustChangePassword: boolean;
}

export interface PrivateProfile extends PersonalLinkFields {
  id: number;
  username: string;
  displayname: string;
  usertype: string;
  moderatorStatus: string;
  initialAccountBalance: number;
  accountBalance: number;
  personalEmoji: string;
  description: string;
  email: string;
  apiKey: string;
  mustChangePassword: boolean;
}

export interface UserCreditResponse {
  credit: number;
}

export interface PortfolioItem {
  marketId: number;
  questionTitle: string;
  yesSharesOwned: number;
  noSharesOwned: number;
  lastBetPlaced: string;
}

export interface Portfolio {
  portfolioItems: PortfolioItem[];
  totalSharesOwned: number;
}

export interface Financial {
  accountBalance: number;
  amountBorrowed: number;
  amountInPlay: number;
  amountInPlayActive: number;
  equity: number;
  maximumDebtAllowed: number;
  potentialProfits: number;
  potentialValue: number;
  realizedProfits: number;
  realizedValue: number;
  retainedEarnings: number;
  totalProfits: number;
  totalSpent: number;
  totalSpentInPlay: number;
  tradingProfits: number;
  unrealizedWorkIncome: number;
  unrealizedWorkProfits: number;
  workProfits: number;
}

export interface FinancialResponse {
  financial: Financial;
}

// --- Admin and lifecycle queues ------------------------------------------------------------------

export interface MarketGroupReviewLink {
  id: number;
  questionTitle: string;
  description?: string;
  groupType: string;
  lifecycleStatus: string;
  status: string;
  answerLabel?: string;
  answerCount: number;
  proposalCost?: number;
  creatorUsername?: string;
  stewardUsername?: string;
}

// A group as the admin review endpoints return it.
export interface MarketGroupReview {
  id: number;
  questionTitle: string;
  description?: string;
  groupType: string;
  probabilityPolicy: string;
  resolutionPolicy: string;
  lifecycleStatus: string;
  status: string;
  proposalCost?: number;
  creatorUsername?: string;
  stewardUsername?: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  resolutionDateTime: string;
  createdAt: string;
  updatedAt: string;
  answerCount: number;
}

export interface AdminMarketGroupAnswerAddition extends Omit<MarketGroupAnswerAddition, 'marketGroup'> {
  marketGroup?: MarketGroupReview;
}

export interface AdminMarketGroupAnswerAdditionsResponse {
  additions: AdminMarketGroupAnswerAddition[];
  total: number;
  limit?: number;
  offset?: number;
}

export interface MarketStewardshipAudit {
  id?: number;
  marketId: number;
  fromStewardUsername?: string;
  toStewardUsername: string;
  actorUsername: string;
  reason?: string;
  createdAt: string;
}

// A row of /v0/admin/markets and /v0/profile/markets: a market, or a group with its child markets.
export interface LifecycleMarket {
  rowKey?: string;
  isMarketGroup?: boolean;
  id: number;
  questionTitle?: string;
  description?: string;
  creatorUsername?: string;
  stewardUsername?: string;
  yesLabel?: string;
  noLabel?: string;
  status: string;
  lifecycleStatus: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  proposalCost?: number;
  stewardshipAudits?: MarketStewardshipAudit[];
  tags?: AdminMarketTag[];
  marketGroup?: MarketGroupReviewLink;
  childMarkets?: LifecycleMarket[];
  createdAt: string;
  updatedAt: string;
  resolutionDateTime: string;
}

export interface LifecycleMarketsResponse {
  markets: LifecycleMarket[];
  total: number;
  limit?: number;
  offset?: number;
}

export interface AdminMarketDescriptionAmendment extends Omit<MarketDescriptionAmendment, 'marketGroup' | 'previousApprovedAmendments'> {
  rowKey?: string;
  isMarketGroupAmendment?: boolean;
  marketGroup?: MarketGroupReviewLink;
  previousApprovedAmendments?: AdminMarketDescriptionAmendment[];
  childAmendments?: AdminMarketDescriptionAmendment[];
}

export interface MarketDescriptionAmendmentsResponse<A = AdminMarketDescriptionAmendment> {
  amendments: A[];
  total: number;
  limit?: number;
  offset?: number;
}

export interface MarketGovernanceSettings {
  autoApproveDescriptionAmendments: boolean;
  autoApproveMarketProposals: boolean;
  autoApproveMarketGroupAnswers: boolean;
  marketGroupAnswerAdditionApprovalPolicy: string;
  version: number;
  updatedBy?: string;
  updatedAt: string;
}

export interface AdminUser {
  id: number;
  username: string;
  displayName: string;
  usertype: string;
  moderatorStatus: string;
  accountBalance: number;
  mustChangePassword: boolean;
  moderatorSuspensionReason?: string;
  moderatorSuspendedBy?: string;
  moderatorSuspendedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

// POST /v0/admin/createuser (bare JSON).
export interface AdminCreateUserResponse {
  message: string;
  username: string;
  password: string;
  usertype: string;
}

export interface AdminUsersResponse {
  users: AdminUser[];
  total: number;
  limit: number;
  offset: number;
}

// --- Market and group activity (enveloped, paged with limit/offset) ------------------------------

export interface MarketBet {
  username: string;
  outcome: Outcome;
  amount: number;
  probability: number;
  placedAt: string;
}

export interface MarketPosition {
  username: string;
  marketId: number;
  yesSharesOwned: number;
  noSharesOwned: number;
  value: number;
  totalSpent: number;
  totalSpentInPlay: number;
  isResolved: boolean;
  resolutionResult: string;
}

export interface MarketPositionsResponse {
  positions: MarketPosition[];
  freshness?: Freshness;
}

export interface LeaderboardRow {
  username: string;
  profit: number;
  currentValue: number;
  totalSpent: number;
  position: string;
  yesSharesOwned: number;
  noSharesOwned: number;
  rank: number;
}

export interface MarketLeaderboardResponse {
  marketId: number;
  leaderboard: LeaderboardRow[];
  total: number;
  freshness?: Freshness;
}

export interface MarketGroupBet extends MarketBet {
  answerMarketId: number;
  answerLabel: string;
  displayOrder: number;
}

export interface MarketGroupBetsResponse {
  groupId: number;
  bets: MarketGroupBet[];
  total: number;
  freshness?: Freshness;
}

export interface MarketGroupPositionAnswer {
  answerMarketId: number;
  answerLabel: string;
  displayOrder: number;
  marketId: number;
  yesSharesOwned: number;
  noSharesOwned: number;
  value: number;
  totalSpent: number;
  totalSpentInPlay: number;
  isResolved: boolean;
  resolutionResult: string;
}

export interface MarketGroupPosition {
  username: string;
  yesSharesOwned: number;
  noSharesOwned: number;
  value: number;
  totalSpent: number;
  totalSpentInPlay: number;
  answers: MarketGroupPositionAnswer[];
}

export interface MarketGroupPositionsResponse {
  groupId: number;
  positions: MarketGroupPosition[];
  total: number;
  freshness?: Freshness;
}

export interface MarketGroupLeaderboardAnswer {
  answerMarketId: number;
  answerLabel: string;
  displayOrder: number;
  profit: number;
  currentValue: number;
  totalSpent: number;
  position: string;
  yesSharesOwned: number;
  noSharesOwned: number;
}

export interface MarketGroupLeaderboardRow extends LeaderboardRow {
  answers: MarketGroupLeaderboardAnswer[];
}

export interface MarketGroupLeaderboardResponse {
  groupId: number;
  leaderboard: MarketGroupLeaderboardRow[];
  total: number;
  freshness?: Freshness;
}

// GET /v0/marketprojection/:id/:amount/:outcome/ (bare).
export interface ProbabilityProjection {
  marketId: number;
  currentProbability: number;
  projectedProbability: number;
  amount: number;
  outcome: Outcome;
}

// GET /v0/users/:username/owned-markets (enveloped).
export interface OwnedMarketsResponse {
  markets: Market[];
  total: number;
}

// --- Market discovery (CMS layouts and the read model) -------------------------------------------

export interface DiscoveryPin {
  id?: number;
  pinType: string;
  marketId?: number;
  targetPageSlug?: string;
  label?: string;
  sortOrder: number;
}

export interface DiscoveryLayout {
  slug: string;
  title: string;
  description: string;
  pageType: string;
  primaryTagSlug: string;
  searchScope: string;
  featuredTopicsEnabled: boolean;
  featuredMarketsEnabled: boolean;
  defaultRecommendationLimit: number;
  curatedRecommendationLimit: number;
  recommendationLimit: number;
  version: number;
  updatedAt?: string;
  pins: DiscoveryPin[];
}

export interface PinnedMarket {
  pin: DiscoveryPin;
  details: MarketDetails;
  groupDetails?: MarketGroupDetails;
}

export interface MarketDiscoveryReadModel {
  layout: DiscoveryLayout;
  topicNav?: DiscoveryLayout;
  markets: MarketOverview[];
  pinnedMarkets: PinnedMarket[];
  total: number;
  freshness: Freshness;
}

// --- CMS content ---------------------------------------------------------------------------------

export interface HomeContent {
  title: string;
  format: string; // 'markdown' or 'html'
  markdown: string;
  html: string;
  version: number;
  updatedAt: string;
}

export interface SocialShareSettings {
  siteName: string;
  defaultDescription: string;
  defaultImageUrl: string;
  imageEnabled: boolean;
  imageAlt: string;
  version: number;
  updatedAt: string;
}

export interface ReportingVisibility {
  systemMetricsPublic: boolean;
  globalLeaderboardPublic: boolean;
  version: number;
  updatedAt: string;
}

// --- Stats and reporting -------------------------------------------------------------------------

export interface SetupConfiguration {
  initialMarketProbability: number;
  initialMarketSubsidization: number;
  initialMarketYes: number;
  initialMarketNo: number;
  createMarketCost: number;
  traderBonus: number;
  groupAddAnswerCost: number;
  groupSoftAnswerThreshold: number;
  groupHardAnswerSafetyCap: number;
  initialAccountBalance: number;
  maximumDebtAllowed: number;
  minimumBet: number;
  maxDustPerSale: number;
  initialBetFee: number;
  buySharesFee: number;
  sellSharesFee: number;
}

export type SetupExplanations = Record<keyof SetupConfiguration, string>;

export interface Stats {
  financialStats: {
    totalMoney: number;
    totalDebtExtended: number;
    totalDebtUtilized: number;
    totalFeesCollected: number;
    totalBonusesPaid: number;
    outstandingPayouts: number;
    totalMoneyInCirculation: number;
  };
  setupConfiguration: SetupConfiguration;
  setupExplanations: SetupExplanations;
}

export interface GlobalLeaderboardEntry {
  username: string;
  totalProfit: number;
  totalCurrentValue: number;
  totalSpent: number;
  activeMarkets: number;
  resolvedMarkets: number;
  earliestBet: string;
  rank: number;
}

export interface GlobalLeaderboard {
  entries: GlobalLeaderboardEntry[];
  freshness?: Freshness;
}

export interface Metric<V = number> {
  value: V;
  formula?: string;
  explanation: string;
}

export interface SystemMetrics {
  moneyCreated: {
    userDebtCapacity: Metric;
    numUsers: Metric;
  };
  moneyUtilized: {
    unusedDebt: Metric;
    activeBetVolume: Metric;
    marketCreationFees: Metric;
    participationFees: Metric;
    bonusesPaid: Metric;
    totalUtilized: Metric;
  };
  verification: {
    balanced: Metric<boolean>;
    surplus: Metric;
  };
  freshness?: Freshness;
}
