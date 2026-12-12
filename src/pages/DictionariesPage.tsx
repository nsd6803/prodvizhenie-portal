import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/api/client";
import type { DictionaryItem } from "@/types/domain";
import { TableSkeleton, ErrorState, EmptyState } from "@/components/common/AsyncStates";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function DictionariesPage() {
  const [items, setItems] = useState<DictionaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<"university" | "branch" | "skill">("university");
  const [name, setName] = useState("");
  const [extra, setExtra] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await apiClient.getDictionaries());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки справочников");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Введите название элемента справочника");
      return;
    }
    const created = await apiClient.createDictionaryItem({
      type: tab,
      name: name.trim(),
      city: tab !== "skill" ? extra.trim() || undefined : undefined,
    });
    setItems((prev) => [created, ...prev]);
    setName("");
    setExtra("");
    toast.success("Запись добавлена в справочник");
  };

  const handleDelete = async (id: string) => {
    await apiClient.deleteDictionaryItem(id);
    setItems((prev) => prev.filter((x) => x.id !== id));
    toast.success("Запись удалена из справочника");
  };

  if (loading) return <TableSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  const renderList = (type: "university" | "branch" | "skill") => {
    const list = items.filter((i) => i.type === type);
    if (list.length === 0) {
      return <EmptyState title="Справочник пуст" description="Добавьте первую запись с помощью формы выше." />;
    }
    return (
      <div className="divide-y divide-[#f1f1f4]">
        {list.map((item) => (
          <div key={item.id} className="flex items-center justify-between py-3 px-2 gap-3">
            <div>
              <p className="text-sm font-medium text-black">{item.name}</p>
              {(item.city || item.code) && (
                <p className="text-xs text-[#aaabb9]">
                  {[item.city, item.code].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => void handleDelete(item.id)}
              className="size-8 text-[#aaabb9] hover:text-[#e7000b]"
              aria-label={`Удалить ${item.name}`}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-[820px]">
      <div>
        <h1 className="text-2xl sm:text-[28px] font-bold text-black">Справочники</h1>
        <p className="text-sm text-[#737373] mt-1">
          Управление корпоративными справочниками ВУЗов-партнёров, филиалов и компетенций.
        </p>
      </div>

      <div className="figma-card p-6 sm:p-7 space-y-6">
        <Tabs value={tab} onValueChange={(v) => setTab(v as "university" | "branch" | "skill")}>
          <TabsList variant="line">
            <TabsTrigger value="university">ВУЗы</TabsTrigger>
            <TabsTrigger value="branch">Филиалы</TabsTrigger>
            <TabsTrigger value="skill">Навыки</TabsTrigger>
          </TabsList>

          <form onSubmit={handleAdd} className="mt-5 flex flex-col sm:flex-row gap-3 items-end">
            <div className="flex-1 w-full space-y-1">
              <Label htmlFor="dict-name">
                {tab === "university"
                  ? "Название ВУЗа"
                  : tab === "branch"
                  ? "Название филиала"
                  : "Название навыка"}
              </Label>
              <Input
                id="dict-name"
                placeholder={
                  tab === "university"
                    ? "Например: МГТУ им. Баумана"
                    : tab === "branch"
                    ? "Например: Кольский филиал"
                    : "Например: TypeScript"
                }
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            {tab !== "skill" && (
              <div className="w-full sm:w-48 space-y-1">
                <Label htmlFor="dict-city">Город</Label>
                <Input
                  id="dict-city"
                  placeholder="Москва"
                  value={extra}
                  onChange={(e) => setExtra(e.target.value)}
                />
              </div>
            )}
            <Button
              type="submit"
              className="bg-[#155dfc] hover:bg-[#104bd4] text-white rounded-lg h-10 px-4 shrink-0 w-full sm:w-auto cursor-pointer"
            >
              <Plus className="size-4 mr-1.5" />
              Добавить
            </Button>
          </form>

          <TabsContent value="university" className="mt-5">
            {renderList("university")}
          </TabsContent>
          <TabsContent value="branch" className="mt-5">
            {renderList("branch")}
          </TabsContent>
          <TabsContent value="skill" className="mt-5">
            {renderList("skill")}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
