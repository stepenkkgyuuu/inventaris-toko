// Matcher tambahan untuk DOM: toBeInTheDocument, toBeDisabled, toHaveTextContent, ...
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import nextEnv from "@next/env";

// Muat variabel lingkungan seperti Next.js. Karena NODE_ENV=test, yang dibaca .env.test.local
// (database inventaris_toko_test), BUKAN .env.local.
nextEnv.loadEnvConfig(process.cwd());

afterEach(() => cleanup());