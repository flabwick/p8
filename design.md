# Structure
Decisions
- **Frontend**: React + TypeScript (matches your P 2 editor)
- **Backend**: Serverless API routes (Next. Js API routes or similar)
- **Database**: Supabase
- **State Management**: Zustand (lightweight, perfect for canvas state)
- **Real-time**: Supabase Realtime subscriptions


The app is going to be a web app that can work on a mobile browser as well easily. No desktop app or mobile app.

NOTE FILE SUPPORT AND FILE BLOCKS ONLY TO BE DONE LATER.


# Frontend
Styling
- Styling will be a neo-brutalist paper-digital style. Shadows should be staggered boxes and 2 D depth instead of drop shadows. Background should be antique white or oatmeal with mostly monochrome look with primary accents in bolder colours and secondary accents in desaturated, faded pastels. Bold borders, layouts with large margins and bento box style dead space. Clicking / tapping button animations should feel vividly like pressing into a robust, physical switch.

There should be a reordering system for the cards and blocks within cards. Should be able to reorder cards and also move blocks in the order of the cards and also in between the cards.
- There should be a button that exist on all of them which essentially folds everything up small and replaces the block or card you're trying to move into a big red x which you can click to cancel and leave it where it is. Then it shows all of the folded blocks or cards as little placeholder entities with things you can press that exist in between them. You press the destination you want and then it moves it. Prevents the clunkiness of drag and drop and reorder arrows.

## Markdown block

**Streaming**

When content is being streamed as generated from refreshes there is an animation that appears to show the block appearing. Then it streams the content and renders as it goes it should be just like how AI chatbots stream in markdown. There should be a square stop function which converts whatever's there into the read only version.

**Read-only**

Shows the rendered markdown. There is a button to toggle it to the editor mode.

Rendering functions
- Headers should have folding functionality like Obsidian.
- Smart backtick handling and pair deletion
- GFM with tables
- VS Code Light syntax highlighting
- Auto-scroll with cursor viewport locking

**Editor**
Should show exactly the same as the read-only markdown no changes in the fonts or styling.  It renders the formatting as it's typed immediately when detected. When you click on a certain line it should then show all the formatting, should be like obsidian in that the formatting punctuation and stuff should only appear when youve actually got the cursor placeholder sitting inside the formatted part.

CodeMirror system. Uses supabase real-time subscriptions and 0.5-second debounced autosave with timestamp conflict resolution. 

**Saving for files.**

Markdown blocks should have the option to be saved into the shelf or library as files. Once they are, they should be visually distinct and when they are changed within the canvas the changes should be synced and saved with the source of truth which they exist on.
# Data structure - Cards


## Versioning and undo
Cards have the following data model system:
- Versions = Immutable snapshots created only by Refresh operations.
- Draft = Ephemeral edit buffer that exists only on the currently loaded version. Edits like typing, toggling buttons, reordering, new blocks etc. Masks the underlying version content. This is the only thing the undo state tracks. Undo reverts to previous draft state does not touch version snapshots. Cleared on navigation or refresh. Lives in zustand as full snapshots.
- Timeline = Linear array of versions. Current position = index pointer.

Navigating using the previous/next button. Current draft is saved to the given version snapshot then the buffer and undo stack is reset to empty. There's a number counter that shows how many refreshes there is like if there's 5 refreshes it says `[5/5]` when you go back to say the third version it says `[3/5]`.

Swithing canvases or closing cards auto-saves the current draft as the version. Refresh creates new version at current_index + 1 

| Control      | Behavior                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------ |
| Undo         | Reverts Draft edits only. Disabled when Draft empty.                                                         |
| Previous     | Loads version at index-1. Saves Draft.                                                                       |
| Next         | Loads version at index+1. Saves Draft. Disabled at latest version.                                           |
| Refresh      | Creates new version after current index and deletes previous future. Requires confirmation if not at latest. |
When the current index < version. Length then it shows a warning with cancel or continue & replace.

Undo stack lasts only as long as you spend on that current navigation point, if you refresh or go next or previous it saves the draft and wipes it. 50 edit max depth.
