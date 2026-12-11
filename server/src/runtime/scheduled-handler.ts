import { drizzle } from "drizzle-orm/d1";
import { CacheImpl } from "../utils/cache";

export async function handleScheduled(
  _controller: ScheduledController | null,
  env: Env,
  ctx: ExecutionContext,
) {
  const schema = await import("../db/schema");
  const db = drizzle(env.DB, { schema });

  const serverConfig = new CacheImpl(db, env, "server.config", "database");
  const clientConfig = new CacheImpl(db, env, "client.config");
  const cache = new CacheImpl(db, env, "cache", undefined, clientConfig);
  const cronState = new CacheImpl(db, env, "cron.state", "database");

  const { friendCrontab } = await import("../services/friends");
  const { rssCrontab } = await import("../services/rss");
  const { sitemapCrontab } = await import("../services/sitemap");

  try {
    await friendCrontab(env, ctx, db, cache, serverConfig, clientConfig);
  } catch (e: any) {
    console.error("[Cron] friendCrontab failed:", e?.message || e);
  }

  try {
    await rssCrontab(env, db, cronState);
  } catch (e: any) {
    console.error("[Cron] rssCrontab failed:", e?.message || e);
  }

  try {
    await sitemapCrontab(env, db, cronState);
  } catch (e: any) {
    console.error("[Cron] sitemapCrontab failed:", e?.message || e);
  }
}
