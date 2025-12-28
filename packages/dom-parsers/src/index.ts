import { FrameworkParser, Framework } from "./types";
import { ReactParser } from "./parsers/react-parser";
import { NextJsParser } from "./parsers/nextjs-parser";
import { NuxtJsParser } from "./parsers/nuxtjs-parser";
import { SvelteParser } from "./parsers/svelte-parser";
import { VueParser } from "./parsers/vue-parser";

export * from "./types";

const parsers: FrameworkParser[] = [
  new NextJsParser(),
  new NuxtJsParser(),
  new ReactParser(),
  new VueParser(),
  new SvelteParser(),
];

/**
 * Detects which framework is being used in the given project root.
 * Iterates through available parsers and returns the first one that claims the project.
 */
export async function detectFramework(rootPath: string): Promise<Framework> {
  for (const parser of parsers) {
    if (await parser.detect(rootPath)) {
      return parser.name;
    }
  }
  return "unknown";
}

/**
 * Gets the parser instance for a specific framework or by detecting it from the path.
 *
 * @param rootPath The root directory of the project
 * @param framework Optional explicit framework name. If provided, skips detection.
 */
export async function getParser(
  rootPath: string,
  framework?: Framework,
): Promise<FrameworkParser | null> {
  if (framework) {
    return parsers.find((p) => p.name === framework) || null;
  }

  const detected = await detectFramework(rootPath);
  if (detected !== "unknown") {
    return parsers.find((p) => p.name === detected) || null;
  }

  return null;
}
