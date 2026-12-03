// Pure helpers for market discovery pages (layout normalisation and chart samples).
export const defaultDiscoveryLayout = {
  title: 'Markets',
  description: '',
  featuredTopicsEnabled: false,
  featuredMarketsEnabled: false,
  recommendationLimit: 20,
  primaryTagSlug: '',
  searchScope: 'all',
  pins: [],
};

export const hasCuratedBlocks = (layout) => (
    layout?.featuredTopicsEnabled || layout?.featuredMarketsEnabled
);

export const sortBySortOrder = (items = []) => [...items].sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));

export const toNumber = (value, fallback = 0) => {
    if (typeof value === 'number') {
        return Number.isFinite(value) ? value : fallback;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
};

export const slugTitle = (slug = '') => slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

export const normalizeDiscoveryLayout = (layout, fallback = {}) => ({
    ...defaultDiscoveryLayout,
    ...fallback,
    ...layout,
    pins: sortBySortOrder(layout?.pins || []),
});

export const attachTagsToPins = (pins = [], tagsBySlug = {}) => (
    sortBySortOrder(pins).map((pin) => (
        pin.pinType === 'discovery_page'
            ? { ...pin, tag: tagsBySlug[pin.targetPageSlug] || pin.tag }
            : pin
    ))
);

export const normalizeProbabilityChanges = (raw = []) => (
    Array.isArray(raw)
        ? raw
            .map((change) => ({
                probability: toNumber(change?.probability ?? change?.Probability),
                timestamp: change?.timestamp ?? change?.Timestamp ?? change?.createdAt ?? change?.CreatedAt,
            }))
            .filter((change) => change.timestamp)
        : []
);

export const currentProbabilityFromDetails = (details) => {
    const changes = normalizeProbabilityChanges(details?.probabilityChanges ?? details?.ProbabilityChanges);
    if (changes.length > 0) {
        return toNumber(changes[changes.length - 1].probability);
    }
    return toNumber(details?.lastProbability ?? details?.LastProbability ?? details?.market?.initialProbability);
};

export const chartSamplesFromDetails = (details) => {
    const changes = normalizeProbabilityChanges(details?.probabilityChanges ?? details?.ProbabilityChanges);
    const currentProbability = currentProbabilityFromDetails(details);
    const market = details?.market || {};
    const fallbackTimestamp = market.createdAt || market.CreatedAt || new Date().toISOString();
    const samples = changes.length > 0
        ? changes.map((change) => ({
            probability: toNumber(change.probability, currentProbability),
            timestamp: new Date(change.timestamp).getTime(),
        }))
        : [{
            probability: currentProbability,
            timestamp: new Date(fallbackTimestamp).getTime(),
        }];

    const validSamples = samples
        .filter((sample) => Number.isFinite(sample.timestamp))
        .sort((left, right) => left.timestamp - right.timestamp);

    if (validSamples.length === 0) {
        return [{
            probability: currentProbability,
            timestamp: Date.now(),
        }];
    }

    return validSamples;
};

export const answerLabel = (answer, index) => (
    answer?.answerLabel || answer?.market?.market?.marketGroup?.answerLabel || `Answer ${index + 1}`
);

export const currentProbabilityFromAnswer = (answer) => {
    const changes = normalizeProbabilityChanges(answer?.probabilityChanges ?? answer?.ProbabilityChanges);
    if (changes.length > 0) {
        return toNumber(changes[changes.length - 1].probability, 0.5);
    }
    return toNumber(
        answer?.summary?.lastProbability
        ?? answer?.market?.lastProbability
        ?? answer?.market?.market?.initialProbability,
        0.5,
    );
};

export const chartSamplesFromAnswer = (answer) => {
    const changes = normalizeProbabilityChanges(answer?.probabilityChanges ?? answer?.ProbabilityChanges);
    const currentProbability = currentProbabilityFromAnswer(answer);
    const market = answer?.market?.market || {};
    const fallbackTimestamp = market.createdAt || market.CreatedAt || new Date().toISOString();
    const samples = changes.length > 0
        ? changes.map((change) => ({
            probability: toNumber(change.probability, currentProbability),
            timestamp: new Date(change.timestamp).getTime(),
        }))
        : [{
            probability: currentProbability,
            timestamp: new Date(fallbackTimestamp).getTime(),
        }];

    return samples
        .filter((sample) => Number.isFinite(sample.timestamp))
        .sort((left, right) => left.timestamp - right.timestamp);
};

export const sampleToPoint = (sample, minTime, maxTime, width, height, inset) => {
    const usableWidth = width - inset * 2;
    const usableHeight = height - inset * 2;
    const timeSpan = Math.max(maxTime - minTime, 1);
    const probability = Math.max(0, Math.min(1, sample.probability));

    return {
        x: inset + ((sample.timestamp - minTime) / timeSpan) * usableWidth,
        y: inset + (1 - probability) * usableHeight,
    };
};

export const buildStepPath = (points) => {
    if (points.length === 0) {
        return '';
    }
    const [first, ...rest] = points;
    const commands = [`M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`];

    rest.forEach((point) => {
        commands.push(`H ${point.x.toFixed(2)}`);
        commands.push(`V ${point.y.toFixed(2)}`);
    });

    if (points.length === 1) {
        commands.push(`H ${first.x.toFixed(2)}`);
    }

    return commands.join(' ');
};

export const answerLinePath = (answer, minTime, maxTime, width, height, inset) => {
    const samples = chartSamplesFromAnswer(answer);
    const fallbackProbability = currentProbabilityFromAnswer(answer);
    const validSamples = samples.length > 0
        ? samples
        : [{ probability: fallbackProbability, timestamp: minTime }];
    const points = validSamples.map((sample) => sampleToPoint(sample, minTime, maxTime, width, height, inset));
    const finalPoint = sampleToPoint(
        { probability: validSamples[validSamples.length - 1]?.probability ?? fallbackProbability, timestamp: maxTime },
        minTime,
        maxTime,
        width,
        height,
        inset,
    );
    return `${buildStepPath(points)} H ${finalPoint.x.toFixed(2)}`;
};

