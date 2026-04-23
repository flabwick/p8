**Introduction**

When the first typewriters were built in the 1870's, engineers deliberately slowed typists down by scattering common letters far apart because the keys would jam. Typewriters are gone now, and yet English laptop and smartphone keyboard in the world still honours the QWERTY keyboard format that hasn't been necessary for half a century.

Economists call this path dependency. With keyboards, it’s no big deal. People type fast enough. It works. If it ain’t broke, don’t fix it.

But AI chat interfaces are different. Here, path dependency is a genuine missed opportunity.

The first LLMs used text boxes and typed conversation because that was the most intuitive demo. One message in, one message out, scrolling ever downward. And to be fair, it's stuck because it's the thing that went so viral. You can talk to an AI and it writes language exactly like a human.

But today's models don't just think in conversations and chat turns, they can generate code, update UIs, parse millions of tokens, and reason across modalities. At their core, LLMs don't talk, they complete token sequences. 

Instead of dragging a slider or mixing and matching context, users have to type "make it a bit more formal" and re-explain their approach over and over, spending time copy-pasting elaborate combinations of context in new chats with different phrasings of prompt instructions to get the results they want. The only thing forcing you to type "make that a bit more formal" instead of dragging a slider is inertia.

You're still translating intent into clumsy written instructions. You're still re-explaining context every conversation. You're still scrolling through a linear thread that treats everything you've ever said as equally important. The model outgrew the interface years ago. We just haven't caught up.

**The solution**


Papyrus is a modified AI chatbot that works more like an interactive form. 

Instead of chats the system works with CANVASES.

Canvases allow you to mix and match the context window with content in different forms. Instead of the context getting ever longer, you can pick and choose the exact context you want.

Canvases include cards and blocks.

Cards are like containers, they contain the blocks. Cards can be created and reordered. Each card has icons at the footer:
- Refresh w/ option for notes
- Undo/redo
- Reorder.
- New markdown block.
- Open file block
- Role selection
- Model selector
- Context selection: Allows you to choose what context the card uses for refresh functions. Options might include all or individual selections of cards or blocks.

Blocks are formatted elements that contain content. There are several types, including:
- Markdown - Both rendered and editable.
- Inputs like selectors
- Interactive elements which can include custom Javascript operations that can complete tasks in the Canvas API.
	- Buttons, inputs, selectors.
- Files (pdf, markdown, epub, txt, pptx, docx, images, HTML, SVG, plots, maths). This allows you to include different content of linked files directly in the context window when you need it, but also makes it easy to TRANSFORM file formats into different more appropriate forms for the AI.
- Tab switchers. This is a block type which includes a selector that changes the state of the block itself. You can select different content as it goes, showing only one at a time.

Blocks have the following states:
- Folded/unfolded. Doesn't affect the context window just a visual thing
- Unlocked, locked. Unlocked means the LLM can overwrite it on refresh. Lock means it can't be edited.
- Hide. A state that only becomes available when locked. Hides the block from the context window entirely, AI can't read it.

Refresh function. This is where the LLM comes in. Instead of typing a message and clicking send, you can click the refresh button within a given card. This will prompt the system to essentially rewrite the card entirely.

**Refreshes**

Refresh functions can do the following
- Write new blocks
	- Can lock/unlock certain states if necessary.
- A block might run a function on its own and receive some kind of result.
	- Perhaps the function is not locked and it just overwrites it immediately.
	- Perhaps the function is in and of itself a prompt.
- Refresh can prompt another refresh after that, like it's own way of thinking, it can finish the refresh and then prompt the system to refresh again after it receives certain results. 
- Can write checkboxes in certain parts and complete work, perhaps exporting files and sending them to the vault as it goes.

Structure of canvas refreshes should appear something like this:

```xml
<canvas-refresh card="card_id">
  <blocks>
    <block type="markdown" id="b1" locked="false">
      <content>New content here</content>
    </block>
    <block type="file" id="b2" locked="true">
      <content>library/doc.pdf</content>
      <!-- locked: preserve existing, do not regenerate -->
    </block>
    <block type="interactive" id="b3" locked="false">
      <content><button>Submit</button></content>
    </block>
  </blocks>
</canvas-refresh>
```

The system will specify the card that is being refreshed, no other cards are edited but the entire canvas is sent to the LLM in the context window.

Refreshes rewrite the entire card. Locked blocks appear in LLM context but output as empty stubs with original IDs. The only thing that's not rewritten. This is to avoid perpetually adding blocks to the cards, the system is programmed to rewrite what's not locked if it's redundant, to keep things you have to lock them.

Unlocked blocks are fully regenerated, could be instructed to be very similar to before or completely redone.

The system will have a streaming parser that collects and streams the response as it comes in from the LLM API. On each API chunk:
- Buffer incoming text
- On `<content>` open → begin capturing
- On `</content>` close → finalize block
- On `<block>` open → create new block placeholder

Per-block rendering:
- Markdown: Stream progressively — render each line/paragraph as received
- All other types (interactive, file, code, selector): Show raw text typing effect during streaming, render fully only after `</content>` closes

Locked blocks:
- Output as `<block locked="true">` with empty `<content/>`
- System preserves original content, does not touch during streaming

**Rules:**

- Delimiters on their own lines only
- `<content>` is literal — no nested parsing
- Locked/hidden blocks omitted from LLM context
- Replace contiguous unlocked range atomically
- Markdown streams progressively; code/file/interactive buffers then renders
- Chained refreshes require user confirmation after 3 hops
- New files go to Shelf; user moves to Library


**Files and functions**

Functions can be written inline within blocks or they can be called on as separate units deeper in the system. Files can also be written inline within blocks but can also be exported and linked and edited through the Canvas API.

Functions are essentially Javascript which can be triggered by events within the Canvas API. You can interact with blocks and files directly, running calculations and whatever code processes and functions you like directly in the Canvas. For power users. The Canvas API allows these things to depend on certain block states, pull and write files, all kinds of potential.

These are function blocks which can be added to the canvas in the same way as files. Added but are synced with the rest of the system almost like a portal to the higher source of truth and can still be edited through the canvas like a portal to the global version. 

Files are organised by a SHELF and a LIBRARY. The shelf is like a chronological dump where new stuff goes. Exported files just go there by default if there's no clear destination. Canvases are in themselves a file that can be put in the shelf. The shelf is a sidebar which allows you to open files within the current canvas, but also open new canvases. Can only have one canvas open, there's essentially the main panel which shows the current canvas and the sidebar that's it. The library includes a folder tree. You can move files from the shelf to the library, they can't be in both. Essentially like an organised favourites folder where you can move stuff you want to come back from that you've dumped in the shelf. Files and canvases can be saved in unique destinations in the library in elaborately nested folder structures. The canvas API can call only files that are in the library not the shelf, this is because naming conventions and file paths are easier.

**Roles**

Roles are essentially written instructions. They have their own tab in the sidebar also and are listed you can add them and subtract them as needed. Essentially just text files which are sent to the AI. You can select a role when you refresh a certain card to personalise how it refreshes.


