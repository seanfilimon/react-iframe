export type Framework = 'react' | 'vue' | 'nextjs' | 'nuxtjs' | 'svelte' | 'unknown';

export interface SourceLocation {
  filePath: string;
  start: { line: number; column: number; index: number };
  end: { line: number; column: number; index: number };
}

/**
 * Represents a structural element extracted from source code.
 * This is a framework-agnostic representation of a UI node.
 */
export interface CodeNode {
  id: string; // Unique identifier for the node
  type: 'element' | 'component' | 'text' | 'fragment';
  tagName: string; // 'div', 'span', 'MyComponent'
  attributes: Record<string, string | boolean | number>;
  children: CodeNode[];
  location: SourceLocation;
  source?: string; // The actual code string for this node
}

/**
 * Result of parsing a project or file
 */
export interface ParseResult {
  framework: Framework;
  entryFile?: string;
  tree: CodeNode | null;
  filesProcessed: string[];
}

/**
 * Definition for an edit operation on the source code
 */
export interface EditOperation {
  nodeId: string;
  type: 'update-attribute' | 'remove-attribute' | 'update-text' | 'wrap-element' | 'delete-node' | 'insert-node';
  key?: string; // For attributes
  value?: any;
  targetNode?: CodeNode; // For insertions
}

/**
 * Interface that all framework-specific parsers must implement
 */
export interface FrameworkParser {
  /**
   * Name of the framework (e.g., 'react', 'vue')
   */
  name: Framework;

  /**
   * Check if the directory looks like a project of this framework
   */
  detect(rootPath: string): Promise<boolean>;

  /**
   * Parse the project (or a specific entry file) into a unified tree
   */
  parse(rootPath: string, entryFile?: string): Promise<ParseResult>;

  /**
   * Apply edits to the source code based on the operation
   * Returns the modified source code for the affected file(s)
   */
  applyEdit(rootPath: string, operation: EditOperation): Promise<void>;
}
