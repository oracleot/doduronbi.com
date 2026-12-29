import {createPreviewHandler, previewMode, RequestError} from "./preview-handler.mjs";
import {createRedisQuota} from "./preview-quota.mjs";
import {runCompanionTurn, companionSimulation, acceptedOfferQuestion} from "./companion-agent.mjs";

export const COMPANION_BRANCH = "feat/ddt-companion-experience";
const SETTINGS = ["MODE","ACCESS_TOKEN","GATEWAY_KEY","REDIS_REST_URL","REDIS_REST_TOKEN",
  "CAP_MICRO_USD","CREDITS_VERIFIED","ORIGIN"];

/** Keep all credential and mode selection separate from the public beta and older preview. */
export function companionEnvironment(env) {
  const scoped = {
    VERCEL_ENV: env.VERCEL_ENV, VERCEL_GIT_COMMIT_REF: env.VERCEL_GIT_COMMIT_REF,
    VERCEL_URL: env.VERCEL_URL, VERCEL_BRANCH_URL: env.VERCEL_BRANCH_URL, NODE_ENV: env.NODE_ENV
  };
  if (env.VERCEL_ENV === "preview" && env.VERCEL_GIT_COMMIT_REF === COMPANION_BRANCH) {
    for (const name of SETTINGS) scoped["DDT_PREVIEW_" + name] = env["DDT_COMPANION_" + name];
  } else if (!env.VERCEL_ENV && env.NODE_ENV === "development" && env.DDT_COMPANION_PROTOTYPE === "1") {
    scoped.DDT_PREVIEW_MODE = "mock";
  }
  return scoped;
}

export function companionMode(env) {
  return previewMode(companionEnvironment(env), COMPANION_BRANCH);
}

export function createCompanionHandler({env=process.env, fetchImpl=fetch, quotaFactory=createRedisQuota}={}) {
  return createPreviewHandler({
    env: companionEnvironment(env), fetchImpl, branch: COMPANION_BRANCH,
    runTurn: runCompanionTurn, simulation: companionSimulation,
    validate(input) {
      if (input.engagement === "explain" && input.question !== acceptedOfferQuestion(input.section)) {
        throw new RequestError("invalid-request", 400);
      }
    },
    gatewayOptions: {providerOptions: {gateway: {zeroDataRetention: true, disallowPromptTraining: true}}},
    quotaFactory: settings => quotaFactory({...settings, namespace: "companion"})
  });
}
