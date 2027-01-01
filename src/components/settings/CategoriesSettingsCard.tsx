"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Check, Pencil, Trash2, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CATEGORIES_QUERY_KEY } from "@/hooks/use-categories";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { fetchCategories, type Category } from "@/lib/categories";
import { triggerRevalidate } from "@/lib/revalidate";

type Result = { error: { code?: string; message: string } | null };

/** Gestion de la liste des catégories : ajout, nom, ordre et suppression. */
const CategoriesSettingsCard = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: categories = [], isLoading, error } = useQuery({
    queryKey: CATEGORIES_QUERY_KEY,
    queryFn: () => fetchCategories(supabase),
  });
  const [newName, setNewName] = useState("");
  const [edited, setEdited] = useState<Category | null>(null);
  const [toDelete, setToDelete] = useState<(Category & { eventCount: number | null }) | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  /** Exécute une écriture, puis recharge la liste ici et sur le site public. */
  const save = async (write: () => PromiseLike<Result>): Promise<boolean> => {
    setIsSaving(true);
    const { error: writeError } = await write();
    if (writeError) {
      toast({
        title: "Catégories non enregistrées",
        description:
          writeError.code === "23505" ? "Une catégorie porte déjà ce nom." : writeError.message,
        variant: "destructive",
      });
    } else {
      await queryClient.invalidateQueries({ queryKey: CATEGORIES_QUERY_KEY });
      void triggerRevalidate();
    }
    setIsSaving(false);
    return !writeError;
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    const position = Math.max(0, ...categories.map((category) => category.position)) + 1;
    if (await save(() => supabase.from("categories").insert({ name, position }))) setNewName("");
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = edited?.name.trim();
    if (!edited || !name) return;
    const update = { name, updated_at: new Date().toISOString() };
    if (await save(() => supabase.from("categories").update(update).eq("id", edited.id))) {
      setEdited(null);
    }
  };

  const handleMove = (index: number, offset: -1 | 1) => {
    const reordered = [...categories];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(index + offset, 0, moved);
    return save(() =>
      supabase
        .from("categories")
        .upsert(reordered.map(({ id, name }, i) => ({ id, name, position: i + 1 }))),
    );
  };

  const askDelete = async (category: Category) => {
    const { count } = await supabase
      .from("events")
      .select("id", { count: "exact", head: true })
      .contains("category_ids", [category.id]);
    setToDelete({ ...category, eventCount: count });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Catégories</CardTitle>
        <CardDescription>
          Proposées à la création d'un événement et dans les filtres du site, dans cet ordre.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleAdd} className="flex gap-2">
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nouvelle catégorie"
            aria-label="Nom de la nouvelle catégorie"
            maxLength={50}
          />
          <Button type="submit" disabled={isSaving || !newName.trim()}>
            Ajouter
          </Button>
        </form>

        {isLoading && <p>Chargement…</p>}
        {error && <p className="text-red-400">Erreur lors du chargement des catégories</p>}
        {!isLoading && !error && categories.length === 0 && <p>Aucune catégorie pour l'instant.</p>}

        <ul className="space-y-2">
          {categories.map((category, index) => (
            <li key={category.id} className="flex items-center gap-1 rounded bg-foreground/5 p-2">
              {edited?.id === category.id ? (
                <form onSubmit={handleRename} className="flex flex-1 items-center gap-1">
                  <Input
                    autoFocus
                    value={edited.name}
                    onChange={(e) => setEdited({ ...edited, name: e.target.value })}
                    onKeyDown={(e) => e.key === "Escape" && setEdited(null)}
                    aria-label={`Nouveau nom de ${category.name}`}
                    maxLength={50}
                  />
                  <Button
                    type="submit"
                    size="icon"
                    variant="ghost"
                    aria-label="Enregistrer"
                    disabled={isSaving || !edited.name.trim()}
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="Annuler"
                    onClick={() => setEdited(null)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </form>
              ) : (
                <>
                  <span className="flex-1 px-2 font-semibold">{category.name}</span>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Monter ${category.name}`}
                    disabled={isSaving || index === 0}
                    onClick={() => handleMove(index, -1)}
                  >
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Descendre ${category.name}`}
                    disabled={isSaving || index === categories.length - 1}
                    onClick={() => handleMove(index, 1)}
                  >
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Renommer ${category.name}`}
                    onClick={() => setEdited(category)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Supprimer ${category.name}`}
                    onClick={() => askDelete(category)}
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </>
              )}
            </li>
          ))}
        </ul>

        <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && setToDelete(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Supprimer « {toDelete?.name} » ?</AlertDialogTitle>
              <AlertDialogDescription>
                {toDelete?.eventCount === 0
                  ? "Aucun événement n'utilise cette catégorie."
                  : `Les événements ${
                      toDelete?.eventCount ? `concernés (${toDelete.eventCount}) ` : ""
                    }sont conservés, mais perdent définitivement cette catégorie.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction
                onClick={() =>
                  toDelete &&
                  void save(() => supabase.from("categories").delete().eq("id", toDelete.id))
                }
              >
                Supprimer
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
};

export default CategoriesSettingsCard;
