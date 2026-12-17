/**
 * This file holds the selectors of the tree view state. `TreeViewReducer.js` describes the state and the terms that
 * the comments in this file use.
 *
 * `TreeViewReducer.js` imports from this file, so this file must not import the reducer.
 */
import { STATUS, TOP_LEVEL_ID } from './TreeViewConstants';

function dropTopLevel(ancestorIds) {
  return ancestorIds.filter((ancestorId) => ancestorId !== TOP_LEVEL_ID);
}

function getChainLinks(chain) {
  return chain.slice(0, -1).map((parentId, index) => [parentId, chain[index + 1]]);
}

export function areChildrenLoading(tree, parentId) {
  return tree.status[parentId] === STATUS.LOADING;
}

function areChildrenLoaded(tree, parentId) {
  return Boolean(tree.childIds[parentId]);
}

function isChildLinked(tree, [parentId, childId]) {
  return areChildrenLoaded(tree, parentId) && tree.childIds[parentId].includes(childId);
}

// Return the chain of the item `id`, or null when the links do not reach the top level.
export function getStoredChain({ items }, id) {
  const chain = [id];
  let item = items[id];
  while (item) {
    if (item.parentId === TOP_LEVEL_ID) {
      return [TOP_LEVEL_ID, ...chain];
    }
    if (chain.includes(item.parentId)) {
      return null;
    }
    chain.unshift(item.parentId);
    item = items[item.parentId];
  }
  return null;
}

// Return the ancestor ids of the item `id`, top level first. Return null when the children of a parent above the item
// lack the next item down.
export function getStoredAncestorIds(tree, id) {
  const chain = getStoredChain(tree, id);
  const isChainComplete = Boolean(chain) && getChainLinks(chain).every((link) => isChildLinked(tree, link));
  return isChainComplete ? chain.slice(1, -1) : null;
}

export function isItemShown(tree, id) {
  const ancestorIds = getStoredAncestorIds(tree, id);
  return Boolean(ancestorIds) && [TOP_LEVEL_ID, ...ancestorIds].every((ancestorId) => tree.expanded.includes(ancestorId));
}

// Check whether the item shows as a parent. An expanded item stays a parent until its children load empty. A child
// added after the server sent `hasChildren: false` then still shows.
export function isParentItem(item, childIds, isItemExpanded) {
  const hasChildren = childIds ? childIds.length > 0 : Boolean(item.hasChildren) || isItemExpanded;
  return Boolean(item.limited) || hasChildren;
}

// Return the id of the highlighted item: the pending item, or else the current item.
export function getHighlightedId(tree) {
  return tree.pendingId === null ? tree.currentId : tree.pendingId;
}

// Check whether the title row and every stored ancestor of the item `id` are expanded.
export function areStoredAncestorsExpanded(tree, id) {
  const chain = getStoredChain(tree, id);
  return Boolean(chain) && chain.slice(0, -1).every((ancestorId) => tree.expanded.includes(ancestorId));
}

// Check whether the item `id` has moved or gone. The children of every parent above the item are loaded, and the
// children of one parent no longer hold the item.
export function isMissingFromLoadedChain(tree, id) {
  const chain = getStoredChain(tree, id);
  const links = chain ? getChainLinks(chain) : [];
  const areAllChildrenLoaded = links.every(([parentId]) => areChildrenLoaded(tree, parentId));
  const isEveryChildLinked = links.every((link) => isChildLinked(tree, link));
  return Boolean(chain) && areAllChildrenLoaded && !isEveryChildLinked;
}

// Return the parent ids that a reload of the items `reloadIds` covers. These are the stored parent of each item, the
// item, and every item below it.
export function getReloadParentIds(tree, reloadIds) {
  const parentIds = new Set();
  const queue = [...reloadIds];
  while (queue.length) {
    const id = queue.pop();
    if (!parentIds.has(id)) {
      parentIds.add(id);
      queue.push(...(tree.childIds[id] || []));
    }
  }
  reloadIds.filter((id) => tree.items[id]).forEach((id) => parentIds.add(tree.items[id].parentId));
  return [...parentIds];
}

// Return the parent ids above the item `id` whose children are not loaded or lack the next item down.
export function getUnloadedChainParentIds(tree, id, ancestorIds) {
  return getChainLinks([TOP_LEVEL_ID, ...dropTopLevel(ancestorIds), id])
    .filter((link) => !isChildLinked(tree, link))
    .map(([parentId]) => parentId);
}

// Check whether the item shows as disabled. An item the member can view but not edit looks the same as one the member
// cannot view.
export function isItemDisabled(item) {
  return item.canView === false || item.canEdit === false;
}

// Check whether the tree waits for the promise of `onMove`.
export function isMovePending(tree) {
  return Boolean(tree.move) && !tree.move.isSettled;
}

// Check whether the tree waits for the promise of `onMove` or for the first reload after the move. Until that reload
// completes, the tree shows the order before the move, so a new move would send a stale order of siblings.
export function isMoveUnfinished(tree) {
  return Boolean(tree.move);
}
