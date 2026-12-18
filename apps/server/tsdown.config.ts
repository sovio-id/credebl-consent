// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 AYANWORKS

import { defineConfig } from "tsdown";

export default defineConfig({
  entry: "./src/index.ts",
  format: "esm",
  outDir: "./dist",
  clean: true,
  noExternal: [/.*/],
});
