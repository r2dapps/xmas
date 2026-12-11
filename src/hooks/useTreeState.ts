import { useCallback } from 'react';
import { AppMode, LightingPreset, TreeState, TreeVariant } from '../types/christmas';
import { soloDatabase } from '../services/soloDatabase';
import { togetherDatabase } from '../services/togetherDatabase';

export function useTreeState(params: {
  mode: AppMode;
  tree: TreeState;
  setTree: React.Dispatch<React.SetStateAction<TreeState>>;
  onSyncTree?: (next: TreeState) => void;
}) {
  const { mode, tree, setTree, onSyncTree } = params;

  const persistTree = useCallback(
    async (next: TreeState) => {
      setTree(next);
      if (mode === 'solo') {
        await soloDatabase.saveTreeState(next);
      } else {
        await togetherDatabase.saveSharedTree(next);
        onSyncTree?.(next);
      }
    },
    [mode, setTree, onSyncTree],
  );

  const setVariant = useCallback(
    (variant: TreeVariant) => {
      void persistTree({
        ...tree,
        variant,
        revision: tree.revision + 1,
        updatedAt: Date.now(),
      });
    },
    [tree, persistTree],
  );

  const setLighting = useCallback(
    (lighting: LightingPreset) => {
      void persistTree({
        ...tree,
        lighting,
        revision: tree.revision + 1,
        updatedAt: Date.now(),
      });
    },
    [tree, persistTree],
  );

  const toggleChristmasEveLight = useCallback(
    (lit?: boolean) => {
      const nextLit = lit ?? !tree.christmasEveLit;
      void persistTree({
        ...tree,
        christmasEveLit: nextLit,
        lighting: nextLit ? 'christmas_eve_glow' : tree.lighting,
        revision: tree.revision + 1,
        updatedAt: Date.now(),
      });
    },
    [tree, persistTree],
  );

  const setDedication = useCallback(
    (dedication: string, completedSequence = tree.completedSequence) => {
      void persistTree({
        ...tree,
        dedication,
        completedSequence,
        revision: tree.revision + 1,
        updatedAt: Date.now(),
      });
    },
    [tree, persistTree],
  );

  const setChristmasEveCeremony = useCallback(
    (dedication: string, lit?: boolean) => {
      const nextLit = lit ?? !tree.christmasEveLit;
      void persistTree({
        ...tree,
        dedication,
        christmasEveLit: nextLit,
        lighting: nextLit ? 'christmas_eve_glow' : tree.lighting,
        revision: tree.revision + 1,
        updatedAt: Date.now(),
      });
    },
    [tree, persistTree],
  );

  return {
    setVariant,
    setLighting,
    toggleChristmasEveLight,
    setDedication,
    setChristmasEveCeremony,
    persistTree,
  };
}
