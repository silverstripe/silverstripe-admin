# Tree View Component

A navigation tree of hierarchical records, such as the site tree. The tree loads the children of each parent when
they are first shown. The state of each tree is kept by `treeId` for the life of the page, so a tree that mounts again
renders as the user left it, scrolled to where the user left it and then just enough to show the current item. An
element around the tree scrolls it, as for the legacy tree, and the tree keeps the scroll offset of that element. A
tree with no scrolling element around it keeps no scroll offset, but still scrolls the page to show a new current item.

The tree does not use the Redux store of the admin. The store, the reducer, the selectors and the actions of the tree
are in this folder, not in `client/src/state`.

The public API of the tree is the `TreeView` properties, the fields of an item and the signature of `getMenuItems`.
Every other file in this folder is internal and can change.

## Example
```js
const props = {
  treeId: 'pages',
  label: 'Site pages',
  titleRowText: 'My site',
  currentId: 6,
  fetchChildren: (parentId) => fetch(`tree/children/${parentId}`).then((response) => response.json()),
  fetchPath: (id) => fetch(`tree/path/${id}`).then((response) => response.json()),
  onOpen: (item) => loadRecord(item.id),
};
<TreeView {...props} />
```

## Properties

 * `treeId` (string, required): The key of the stored state. Trees mounted with the same `treeId` share one state,
   the current item included, so give those trees the same `currentId`.
 * `fetchChildren` (function, required): Called with a parent id, or `0` for the top level. Returns a promise of an
   array of items. When the promise rejects or the value is not an array of items, the tree shows a failed item with
   a retry. A parent whose children are loaded keeps them.
 * `fetchPath` (function): Called with an item id to reveal a current item that is not loaded yet. Returns a promise
   of the ancestor ids, top level first, without the item. The tree stores an id sent as a string as a number. After
   a failure, the tree calls it again on the next mount or reload.
 * `currentId` (number or string): The id of the current item. The tree reveals the item when the id changes.
 * `reloadKey` (number or string): The tree loads the top-level items and all the shown children again when this
   value differs from the value the tree last loaded with. A tree that mounts again with the same value does not
   reload. It still calls `fetchPath` and `fetchChildren` to reveal a new current item.
 * `reloadIds` (array of numbers or strings): The ids of the items to reload when `reloadKey` changes, such as a saved
   record. The tree loads again only the shown children of each item's parent, of the item and of the items below it.
   It reloads the whole tree when an item is loaded but hidden, or when no id is valid. Only the current item is
   followed to a new parent, so leave out `reloadIds` for another item that may have moved.
 * `onOpen` (function): Called with the item and the event on a plain click on an item that the member can view. The
   tree stops the click from following `editUrl`. Without `onOpen`, the click follows `editUrl`. The clicked item
   stays highlighted until `currentId` changes, unless the function returns `false`, or returns a promise that
   rejects or resolves to `false`. The highlight does not move `aria-current`, which follows `currentId`.
 * `onShowAsList` (function): Called with the item and the event on a plain click on the "show as list" link of an item
   with too many children to show. The tree stops the click from following `listViewUrl`. Without `onShowAsList`, the
   click follows `listViewUrl`.
 * `getMenuItems` (function): Called with an item and `{ open }` when the user asks for the context menu of the item
   with a right-click, the context menu key or Shift+F10 on its link. Returns the `items` of a `ContextMenu`, whose
   `onSelect` gets the item. `open(item, event)` opens the item as a plain click on it does, with the event the menu
   passes to `onSelect`. The tree view mounts a new menu each time it shows one, so an item with `loadItems` loads its
   submenu items each time. With no function, or no items, the browser shows its own menu. Focus goes back to the link
   after Escape, Tab, an action that does not move focus, or a dismiss while focus is in the menu. The menu closes
   when the tree no longer shows the item, for example after a reload removes the item.
 * `label` (string, required): The accessible name of the tree.
 * `titleRowText` (string): The text of the title row. A tree without a title has no title row. Trees that share a
   `treeId` must all have a title row or all have none. Otherwise, while the title row is collapsed, the tree without a
   title row does not scroll to the current item, closes its context menu at once, and loses the children of its
   expanded items on a reload.
 * `isSidePanel` (boolean): Whether the tree has the narrow layout of a side panel.

Keep the same `fetchChildren`, `onOpen` and `onShowAsList` functions across renders. A new function in any of them
renders every item again.

## Items

Each item from `fetchChildren` is an object with an `id` that is a positive whole number. The tree stores an `id`
sent as a string as a number. The tree reads these fields:

 * `id` (number, required): The id of the record.
 * `treeTitle` (string): The title of the item.
 * `tooltip` (string): The `title` attribute of the link.
 * `editUrl` (string): The `href` of the link.
 * `recordClass` (string): The class of the record, rendered as `data-recordtype`.
 * `classes` (string): Extra class names for the item.
 * `iconClasses` (string): The class names of the icon.
 * `statusFlags` (array): The status flags of the record, each with a `key`, a `text` and a `title`, which can be
   null. Each flag renders as a `StatusBadge`, with the `title` as its tooltip.
 * `hasChildren` (boolean): Whether the item has children to load.
 * `limited` (boolean): Whether the item has too many children to show. The tree shows a "show as list" link in
   place of the children.
 * `listViewUrl` (string): The `href` of the "show as list" link.
 * `canView` (boolean): `false` shows the item as disabled and stops a plain click on it. The browser handles any
   other click as for a link.
 * `canEdit` (boolean): `false` shows the item as disabled. A click still opens the item.

The tree does not read a `parentId` field. It records each item under the parent whose children it requested.
