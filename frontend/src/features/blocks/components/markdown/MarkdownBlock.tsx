import { useState } from 'react';
import { MarkdownBlock } from '@/contracts/blocks/markdown';
import { BlockState } from '@/contracts/block';
import { MarkdownEditor } from './MarkdownEditor';

interface MarkdownBlockProps {
  block: MarkdownBlock;
  onUpdate: (payload: Partial<MarkdownBlock['payload']>) => void;
  onStateToggle: (state: BlockState) => void;
}

const DEMO_CONTENT = `# Welcome to Markdown

This is a comprehensive demo of the markdown renderer with **proper styling** and *sophisticated rendering*. Click on headings H1-H3 to collapse/expand their sections.

## H2 - Features Overview

Here's what this renderer supports:

- **Bold text** for emphasis
- *Italic text* for subtle notes
- \`inline code\` for technical terms
- Proper heading levels (H1-H6) with folding
- Tables with clean styling
- Code blocks with language detection
- Blockquotes and horizontal rules

### H3 - Text Formatting

You can use **bold**, *italic*, and \`inline code\` freely. Links work too: [Visit Example](https://example.com)

Try combining **bold and *nested italic*** or *__both__** for emphasis.

#### H4 - Lists Deep Dive

Lists come in two flavors:

- Unordered items with bullets
- Nested support (coming soon)
- Clean spacing

And ordered:

1. First step in a process
2. Second step follows
3. Third completes the sequence

##### H5 - Minor Details

H5 headings are uppercased with subtle letter-spacing, perfect for minor section breaks within larger topics.

###### H6 - Footnotes & Annotations

The smallest heading level, ideal for metadata, version notes, or supplementary information.

---

## H2 - Code Examples

Code rendering distinguishes between inline and block contexts.

### H3 - Inline Code

Use \`const greeting = "hello"\` within sentences. The styling provides subtle background highlighting without being distracting.

You can also reference \`function names\`, \`variable names\`, or \`type annotations\` naturally in technical writing.

#### H4 - TypeScript Example

Here's a dedicated code block:

\`\`\`typescript
interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user' | 'viewer';
}

function authenticate(user: User): Promise<boolean> {
  const token = generateToken(user.email);
  return verifyToken(token);
}

console.log(authenticate(currentUser));
\`\`\`

#### H4 - Python Example

Another language shows how syntax labeling works:

\`\`\`python
from dataclasses import dataclass
from typing import Optional

@dataclass
class Article:
    title: str
    content: str
    author: Optional[str] = None
    
    def summary(self, max_length: int = 100) -> str:
        if len(self.content) <= max_length:
            return self.content
        return self.content[:max_length] + "..."

article = Article("Demo", "This is a longer article content...")
print(article.summary())
\`\`\`

##### H5 - Code Block Features

- Language label appears in top-right corner
- Monospace font with proper spacing
- Distinct background color from inline code
- Scrollable for long lines

---

## H2 - Table Support

Tables render with clean borders and subtle hover states.

### H3 - Feature Matrix

| Feature | Status | Priority | Notes |
|---------|--------|----------|-------|
| Headings H1-H6 | ✅ Complete | High | Foldable H1-H3 |
| Code Blocks | ✅ Complete | High | Language labels |
| Tables | ✅ Complete | Medium | Hover states |
| Lists | ✅ Complete | Medium | Ordered & unordered |
| Blockquotes | ✅ Complete | Low | Styled accent border |

#### H4 - Team Directory

Another table example with different data:

| Name | Role | Location | Availability |
|------|------|----------|--------------|
| Alice Chen | Senior Developer | San Francisco | Mon-Fri |
| Bob Martinez | UX Designer | New York | Tue-Sat |
| Charlie Kim | Engineering Manager | London | Mon-Fri |
| Diana Ross | QA Engineer | Remote | Flexible |

##### H5 - Table Notes

Tables use alternating row backgrounds on hover for readability. Headers are capitalized with increased letter-spacing.

---

## H2 - Additional Formatting

### H3 - Blockquotes

> This is a blockquote for important notes, citations, or highlighted information. The accent border makes it stand out naturally.

> **Pro tip:** You can combine blockquotes with **bold text** for emphasis in callout sections.

#### H4 - Nested Content Under Blockquotes

Content flows properly after blockquotes without spacing issues.

### H3 - Horizontal Rules

The section below is separated by a gradient rule:

---

Notice how the rule fades at the edges rather than being a harsh line.

## H2 - Final Section

### H3 - Summary

This demo showcases:

1. All six heading levels with distinct styling
2. Collapsible sections for H1-H3 (click to try!)
3. Inline vs dedicated code blocks
4. Tables with hover states
5. Rich text formatting

#### H4 - Getting Started

To use the markdown block, simply provide content in the payload. Empty content falls back to this demo.

##### H5 - Configuration

Future versions may support:

- Custom heading anchors
- Table of contents generation
- Syntax highlighting themes

###### H6 - Version 1.0.0

Initial implementation with core markdown support.

---

*Thanks for exploring the markdown renderer!* 🚀
`;

export function MarkdownBlockComponent({ block, onUpdate }: MarkdownBlockProps) {
  const [isEditing, setIsEditing] = useState(false);
  const content = block.payload.content || DEMO_CONTENT;

  const handleContentChange = (value: string) => {
    onUpdate({ content: value });
  };

  const toggleEdit = () => {
    setIsEditing((prev) => !prev);
  };

  const handleDoubleClick = () => {
    if (!isEditing) {
      setIsEditing(true);
    }
  };

  return (
    <div className="markdown-block-container">
      {/* Edit toggle button */}
      <div className="flex justify-end mb-2">
        <button
          onClick={toggleEdit}
          className={`
            inline-flex items-center gap-1.5 px-3 py-1.5
            text-xs font-medium rounded-md
            border border-solid transition-colors duration-150
            ${isEditing
              ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
              : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
            }
          `}
          title={isEditing ? 'Switch to preview mode' : 'Switch to edit mode'}
        >
          {isEditing ? (
            <>
              {/* Eye icon for preview */}
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span>Preview</span>
            </>
          ) : (
            <>
              {/* Pencil icon for edit */}
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
              <span>Edit</span>
            </>
          )}
        </button>
      </div>

      {/* Both modes use CodeMirror — preview has no cursor tracking */}
      <MarkdownEditor
        content={content}
        onChange={handleContentChange}
        readOnly={!isEditing}
        onDoubleClick={handleDoubleClick}
      />
    </div>
  );
}
