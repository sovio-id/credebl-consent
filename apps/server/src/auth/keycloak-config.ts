// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 AYANWORKS

export type InstanceEnvironment = "LOCAL" | "DEV" | "QA" | "PROD";
export type InstanceMode = "DEV" | "QA" | "PROD";

export interface KeycloakInstanceConfig {
  environment: InstanceEnvironment;
  url: string;
  realm: string;
  issuer: string;
}

const ALLOWED_ENVIRONMENTS: Record<InstanceMode, InstanceEnvironment[]> = {
  DEV: ["LOCAL", "DEV", "QA"],
  QA: ["LOCAL", "QA"],
  PROD: ["PROD"],
};

function buildIssuer(url: string, realm: string): string {
  return `${url}/realms/${realm}`;
}

export function getInstanceMode(): InstanceMode {
  const raw = process.env.INSTANCE_MODE;
  if (!raw) {
    throw new Error("INSTANCE_MODE is not set. Must be one of: DEV, QA, PROD.");
  }
  const mode = raw.trim().toUpperCase() as InstanceMode;
  if (!["DEV", "QA", "PROD"].includes(mode)) {
    throw new Error(
      `Invalid INSTANCE_MODE: "${raw}". Must be one of: DEV, QA, PROD.`,
    );
  }
  return mode;
}

function loadAllConfigs(): KeycloakInstanceConfig[] {
  const definitions: Array<{ env: InstanceEnvironment; urlKey: string; realmKey: string }> = [
    { env: "LOCAL", urlKey: "LOCAL_KEYCLOAK_URL", realmKey: "LOCAL_KEYCLOAK_REALM" },
    { env: "DEV",   urlKey: "DEV_KEYCLOAK_URL",   realmKey: "DEV_KEYCLOAK_REALM"   },
    { env: "QA",    urlKey: "QA_KEYCLOAK_URL",    realmKey: "QA_KEYCLOAK_REALM"    },
    { env: "PROD",  urlKey: "PROD_KEYCLOAK_URL",  realmKey: "PROD_KEYCLOAK_REALM"  },
  ];

  const configs: KeycloakInstanceConfig[] = [];

  for (const { env, urlKey, realmKey } of definitions) {
    const url = process.env[urlKey]?.trim();
    const realm = process.env[realmKey]?.trim();

    if (url && realm) {
      configs.push({ environment: env, url, realm, issuer: buildIssuer(url, realm) });
    }
  }

  return configs;
}

export function logConfiguredIssuers(): void {
  const configs = loadAllConfigs();
  const mode = getInstanceMode();
  const allowed = ALLOWED_ENVIRONMENTS[mode];
  console.log(`[Keycloak] INSTANCE_MODE=${mode}, allowed environments: ${allowed.join(", ")}`);
  for (const c of configs) {
    const active = allowed.includes(c.environment) ? "✓" : "✗";
    console.log(`  [${active}] ${c.environment}: ${c.issuer}`);
  }
}

export function resolveConfigByIssuer(issuer: string): KeycloakInstanceConfig | null {
  const configs = loadAllConfigs();
  return configs.find((c) => c.issuer === issuer) ?? null;
}

export function isEnvironmentAllowed(environment: InstanceEnvironment): boolean {
  const mode = getInstanceMode();
  return ALLOWED_ENVIRONMENTS[mode].includes(environment);
}
