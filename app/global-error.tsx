"use client";

/* eslint-disable @next/next/no-img-element */

export default function GlobalError({ reset }: { reset: () => void }) {
  return <html lang="en"><body style={{ margin: 0, background: "#f5f7f8", color: "#182332", fontFamily: "Arial, sans-serif" }}><main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}><div><img src="/tradebit-mark.svg" alt="Tradebit" width="54" height="54" style={{ display: "block", margin: "0 auto 18px" }} /><p style={{ margin: "0 0 8px", color: "#0b9b6d", fontSize: 11, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase" }}>Tradebit</p><h1 style={{ margin: "0 0 10px", fontSize: 28 }}>The workspace needs a restart.</h1><p style={{ maxWidth: 390, margin: "0 auto 20px", color: "#637083", lineHeight: 1.5 }}>A protected recovery screen is available. Your account data was not changed by this error.</p><button onClick={() => reset()} style={{ minHeight: 40, padding: "0 16px", border: 0, borderRadius: 8, color: "#fff", background: "#0b9b6d", fontWeight: 700, cursor: "pointer" }}>Reload workspace</button></div></main></body></html>;
}
