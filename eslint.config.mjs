import nextConfig from "eslint-config-next";

const tradebitLintConfig = [
  ...nextConfig,
  {
    // Data-fetching effects intentionally update request state and are guarded
    // by AbortController/cancellation in the affected components.
    rules: {
      "react-hooks/set-state-in-effect": "off",
    },
  },
];

export default tradebitLintConfig;
