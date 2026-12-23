// Pure physics/chemistry model for the 3D Island Water Purification Lab (no DOM dependencies)

export const DRINKABLE_LIMITS = Object.freeze({
  maxTurbidityNtu: 5,
  maxSaltPpm: 500,
  maxOdorPct: 10,
});

export const WATER_SOURCES = Object.freeze({
  river: Object.freeze({
    id: 'river',
    turbidityNtu: 88,
    saltPpm: 180,
    odorPct: 68,
    hasLeaves: true,
    rawColorHex: 0x8d673e,
  }),
  sea: Object.freeze({
    id: 'sea',
    turbidityNtu: 6,
    saltPpm: 35000,
    odorPct: 22,
    hasLeaves: false,
    rawColorHex: 0x1b96b8,
  }),
  mixed: Object.freeze({
    id: 'mixed',
    turbidityNtu: 96,
    saltPpm: 28000,
    odorPct: 78,
    hasLeaves: true,
    rawColorHex: 0x7e5f3c,
  }),
});

export const DEFAULT_STATE = Object.freeze({
  sourceId: 'mixed',
  sediment: true,
  alum: false,
  filter: true,
  carbon: true,
  distill: true,
  microView: false,
});

function round1(n) {
  return Math.round(n * 10) / 10;
}

function roundInt(n) {
  return Math.round(n);
}

export function normalizeState(input = {}) {
  const sourceId = WATER_SOURCES[input.sourceId] ? input.sourceId : DEFAULT_STATE.sourceId;
  return {
    sourceId,
    sediment: Boolean(input.sediment ?? DEFAULT_STATE.sediment),
    alum: Boolean(input.alum ?? DEFAULT_STATE.alum),
    filter: Boolean(input.filter ?? DEFAULT_STATE.filter),
    carbon: Boolean(input.carbon ?? DEFAULT_STATE.carbon),
    distill: Boolean(input.distill ?? DEFAULT_STATE.distill),
    microView: Boolean(input.microView ?? DEFAULT_STATE.microView),
  };
}

export function getClarityGrade(turbidityNtu) {
  if (turbidityNtu <= DRINKABLE_LIMITS.maxTurbidityNtu) return 'clear';
  if (turbidityNtu <= 30) return 'hazy';
  return 'muddy';
}

export function computePurification(rawInput = {}) {
  const state = normalizeState(rawInput);
  const source = WATER_SOURCES[state.sourceId];

  const raw = {
    turbidityNtu: source.turbidityNtu,
    saltPpm: source.saltPpm,
    saltPermille: round1(source.saltPpm / 1000),
    odorPct: source.odorPct,
    hasLeaves: source.hasLeaves,
    clarityGrade: getClarityGrade(source.turbidityNtu),
  };

  // Stage 1: Sedimentation tank (gravity settling + optional alum flocculation)
  // Removes larger insoluble suspended solids and floating leaves; NEVER removes dissolved salt.
  let s1Turb = raw.turbidityNtu;
  let s1Salt = raw.saltPpm;
  let s1Odor = raw.odorPct;
  let settledPct = 0;
  let leavesRemoved = !raw.hasLeaves;

  if (state.sediment) {
    const removalRate = state.alum ? 0.82 : 0.62;
    settledPct = roundInt(removalRate * 100);
    s1Turb = round1(Math.max(2.5, raw.turbidityNtu * (1 - removalRate)));
    s1Odor = round1(raw.odorPct * (state.alum ? 0.8 : 0.88));
    leavesRemoved = true;
  }

  const afterSediment = {
    active: state.sediment,
    alumActive: state.sediment && state.alum,
    turbidityNtu: s1Turb,
    saltPpm: s1Salt,
    saltPermille: round1(s1Salt / 1000),
    odorPct: s1Odor,
    settledPct,
    leavesRemoved,
    clarityGrade: getClarityGrade(s1Turb),
  };

  // Stage 2: Multi-layer filter tower (pebbles -> quartz sand -> activated carbon -> cotton)
  // Traps fine suspended particles & absorbs pigment/odor (when carbon is active);
  // Dissolved salt ions pass straight through!
  let s2Turb = s1Turb;
  let s2Salt = s1Salt;
  let s2Odor = s1Odor;
  const carbonActive = state.filter && state.carbon;
  const saltPassedThrough = state.filter && s1Salt > DRINKABLE_LIMITS.maxSaltPpm;

  if (state.filter) {
    // Without prior sedimentation on very muddy water, filter clogs slightly and leaves slight haze
    const filterEfficiency = state.sediment ? 0.955 : (s1Turb > 60 ? 0.935 : 0.96);
    s2Turb = round1(Math.max(0.6, s1Turb * (1 - filterEfficiency)));
    s2Odor = round1(carbonActive ? Math.max(2, s1Odor * 0.08) : Math.max(6, s1Odor * 0.72));
    leavesRemoved = true;
  }

  const afterFilter = {
    active: state.filter,
    carbonActive,
    turbidityNtu: s2Turb,
    saltPpm: s2Salt,
    saltPermille: round1(s2Salt / 1000),
    odorPct: s2Odor,
    saltPassedThrough,
    clarityGrade: getClarityGrade(s2Turb),
  };

  // Stage 3: Boiling & condensation distillation
  // Vaporizes pure water and condenses it, leaving dissolved salt crystals behind in the flask.
  let s3Turb = s2Turb;
  let s3Salt = s2Salt;
  let s3Odor = s2Odor;
  let saltCrystallizedG = 0;
  const scalingRisk = state.distill && s2Turb > 25;

  if (state.distill) {
    // 1 liter of water at saltPpm mg/L yields ~saltPpm/1000 grams of salt crystal
    saltCrystallizedG = round1(s2Salt / 1000);
    s3Turb = scalingRisk ? 1.2 : 0.3;
    s3Salt = s2Salt > 1000 ? 8 : Math.min(s2Salt, 5);
    s3Odor = 1;
  }

  const afterDistill = {
    active: state.distill,
    turbidityNtu: s3Turb,
    saltPpm: s3Salt,
    saltPermille: round1(s3Salt / 1000),
    odorPct: s3Odor,
    saltCrystallizedG,
    scalingRisk,
    clarityGrade: getClarityGrade(s3Turb),
  };

  // Final evaluation
  const finalTurb = s3Turb;
  const finalSalt = s3Salt;
  const finalOdor = s3Odor;
  const clarityGrade = getClarityGrade(finalTurb);
  const clearEnough = finalTurb <= DRINKABLE_LIMITS.maxTurbidityNtu;
  const freshEnough = finalSalt <= DRINKABLE_LIMITS.maxSaltPpm;
  const odorFree = finalOdor <= DRINKABLE_LIMITS.maxOdorPct;
  const drinkable = clearEnough && freshEnough && odorFree;

  const stepsUsed = (state.sediment ? 1 : 0) + (state.filter ? 1 : 0) + (state.distill ? 1 : 0);

  let verdictKey = 'raw_unprocessed';
  if (drinkable) {
    verdictKey = scalingRisk ? 'drinkable_with_scaling' : 'drinkable';
  } else if (stepsUsed === 0) {
    verdictKey = 'raw_unprocessed';
  } else if (clearEnough && !freshEnough) {
    verdictKey = 'clear_but_salty';
  } else if (clearEnough && freshEnough && !odorFree) {
    verdictKey = 'clear_but_odor';
  } else if (!clearEnough && !freshEnough) {
    verdictKey = 'turbid_and_salty';
  } else {
    verdictKey = 'turbid';
  }

  // Optimal efficiency check per water source
  let efficiency = 'incomplete';
  if (drinkable) {
    if (state.sourceId === 'river') {
      efficiency = state.distill ? 'overkill' : 'optimal';
    } else if (state.sourceId === 'sea') {
      efficiency = (!state.sediment && !state.filter && state.distill) ? 'optimal' : 'overkill';
    } else {
      // mixed muddy saltwater: sediment + filter + distill is optimal (no scaling)
      efficiency = scalingRisk ? 'scaling' : 'optimal';
    }
  }

  return {
    state,
    raw,
    afterSediment,
    afterFilter,
    afterDistill,
    final: {
      turbidityNtu: finalTurb,
      saltPpm: finalSalt,
      saltPermille: round1(finalSalt / 1000),
      odorPct: finalOdor,
      clarityGrade,
      clearEnough,
      freshEnough,
      odorFree,
      drinkable,
      verdictKey,
      scalingRisk,
      stepsUsed,
      efficiency,
    },
  };
}
