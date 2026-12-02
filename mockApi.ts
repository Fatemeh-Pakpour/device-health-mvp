/**
 * Fake Device Health API. Use it as if it were a real HTTP client.
 *
 * - Responses are slow (simulated network latency).
 * - Requests fail some of the time, like real networks do.
 * - Timestamps are shifted so the data always looks "recent" relative to now.
 * - Acknowledged issues are remembered in memory until the page reloads.
 *
 * You may change failure rates or delays while developing, but please hand in
 * the file with its original defaults so we can see how your UI behaves.
 *
 * All data is fictional. No real customers, machines or devices.
 */
import raw from './devices.json';
import type { Device } from './types';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface FetchDevicesOptions {
  /** 'large' returns ~19,000 devices instead of 240. Not needed for the case. */
  fleetSize?: 'normal' | 'large';
  /** Probability (0 to 1) that the request fails. Default 0.15 */
  failureRate?: number;
}

const GENERATED_AT = Date.parse((raw as { generatedAt: string }).generatedAt);
const acknowledged = new Map<string, string>(); // issueId -> acknowledgedAt

const sleep = (min: number, max: number) =>
  new Promise((resolve) => setTimeout(resolve, min + Math.random() * (max - min)));

const shift = (value: string | null, offsetMs: number): string | null =>
  value === null ? null : new Date(Date.parse(value) + offsetMs).toISOString();

function prepare(devices: Device[]): Device[] {
  const offset = Date.now() - GENERATED_AT;
  // Deep clone so nothing you mutate leaks back into the "server".
  const copy: Device[] = JSON.parse(JSON.stringify(devices));
  for (const device of copy) {
    device.lastSeenAt = shift(device.lastSeenAt, offset) as string;
    for (const issue of device.issues) {
      issue.detectedAt = shift(issue.detectedAt, offset) as string;
      if (acknowledged.has(issue.id) && issue.status === 'open') {
        issue.status = 'acknowledged';
      }
    }
  }
  return copy;
}

function multiply(devices: Device[], times: number): Device[] {
  const result: Device[] = [];
  for (let n = 0; n < times; n++) {
    for (const device of devices) {
      result.push({
        ...device,
        id: `${device.id}_${n}`,
        serialNumber: String(Number(device.serialNumber) + n * 1_000_000),
        issues: device.issues.map((issue) => ({ ...issue, id: `${issue.id}_${n}` })),
      });
    }
  }
  return result;
}

/** GET /device-health/devices */
export async function fetchDevices(options: FetchDevicesOptions = {}): Promise<Device[]> {
  const { fleetSize = 'normal', failureRate = 0.15 } = options;
  const large = fleetSize === 'large';
  await sleep(large ? 1500 : 400, large ? 3000 : 1200);
  if (Math.random() < failureRate) {
    throw new ApiError(503, 'Device Health service is temporarily unavailable');
  }
  const devices = prepare((raw as unknown as { devices: Device[] }).devices);
  return large ? multiply(devices, 80) : devices;
}

/** POST /device-health/issues/:issueId/acknowledge */
export async function acknowledgeIssue(
  deviceId: string,
  issueId: string,
): Promise<{ issueId: string; acknowledgedAt: string }> {
  await sleep(300, 800);
  if (Math.random() < 0.2) {
    throw new ApiError(500, `Could not acknowledge issue ${issueId} on device ${deviceId}`);
  }
  const acknowledgedAt = new Date().toISOString();
  acknowledged.set(issueId, acknowledgedAt);
  return { issueId, acknowledgedAt };
}
