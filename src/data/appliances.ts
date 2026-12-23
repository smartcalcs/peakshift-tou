import type { RateTier } from './utilityPresets';

export interface ApplianceItem {
  id: string;
  name: string;
  watts: number;
  hoursPerRun: number;
  runsPerWeek: number;
  enabled: boolean;
  currentTier: RateTier;
  targetTier: Exclude<RateTier, 'peak'>;
  unitLabel: 'cycle' | 'session' | 'day' | 'run';
  isCustom?: boolean;
}

export const DEFAULT_APPLIANCES: ApplianceItem[] = [
  {
    id: 'electric-dryer',
    name: 'Electric Clothes Dryer',
    watts: 3000,
    hoursPerRun: 1,
    runsPerWeek: 5,
    enabled: true,
    currentTier: 'peak',
    targetTier: 'offPeak',
    unitLabel: 'cycle',
  },
  {
    id: 'dishwasher',
    name: 'Dishwasher',
    watts: 1800,
    hoursPerRun: 1.5,
    runsPerWeek: 5,
    enabled: true,
    currentTier: 'peak',
    targetTier: 'offPeak',
    unitLabel: 'cycle',
  },
  {
    id: 'ev-charger-l2',
    name: 'Level 2 EV Charger',
    watts: 7200,
    hoursPerRun: 3,
    runsPerWeek: 3,
    enabled: true,
    currentTier: 'peak',
    targetTier: 'superOffPeak',
    unitLabel: 'session',
  },
  {
    id: 'central-ac',
    name: 'Central AC / Heat Pump',
    watts: 3500,
    hoursPerRun: 3,
    runsPerWeek: 7,
    enabled: false,
    currentTier: 'peak',
    targetTier: 'offPeak',
    unitLabel: 'day',
  },
  {
    id: 'water-heater',
    name: 'Electric Water Heater',
    watts: 4500,
    hoursPerRun: 2,
    runsPerWeek: 7,
    enabled: false,
    currentTier: 'peak',
    targetTier: 'superOffPeak',
    unitLabel: 'day',
  },
  {
    id: 'washing-machine',
    name: 'Washing Machine',
    watts: 500,
    hoursPerRun: 1,
    runsPerWeek: 5,
    enabled: false,
    currentTier: 'peak',
    targetTier: 'offPeak',
    unitLabel: 'cycle',
  },
  {
    id: 'space-heater',
    name: 'Space Heater',
    watts: 1500,
    hoursPerRun: 3,
    runsPerWeek: 5,
    enabled: false,
    currentTier: 'peak',
    targetTier: 'offPeak',
    unitLabel: 'day',
  },
  {
    id: 'pool-pump',
    name: 'Pool Pump',
    watts: 1500,
    hoursPerRun: 4,
    runsPerWeek: 7,
    enabled: false,
    currentTier: 'peak',
    targetTier: 'superOffPeak',
    unitLabel: 'day',
  },
];
