// Plain Node: available even when devDependencies are omitted at runtime.
const name = process.argv[2];
if (!["fulfillment", "pricing"].includes(name) || !process.env.CRON_SECRET) process.exit(1);
try {
  const response = await fetch(`http://127.0.0.1:${process.env.PORT || 3000}/api/cron/${name}`, {
    method: "POST", headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` },
    signal: AbortSignal.timeout(55 * 60_000),
  });
  if (!response.ok) throw new Error();
  console.log(JSON.stringify({ job: name, ok: true, at: new Date().toISOString() }));
} catch {
  console.error(JSON.stringify({ job: name, ok: false, at: new Date().toISOString() }));
  process.exitCode = 1;
}
