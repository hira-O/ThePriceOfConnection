"use client"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

/** One card, several views: only the active view is mounted, which keeps 3D scenes and maps light. */
export function ViewTabs({ tabs }: { tabs: { value: string; label: string; insight?: string; content: React.ReactNode }[] }) {
  return (
    <Tabs defaultValue={tabs[0].value} className="gap-4">
      <TabsList className="flex-wrap h-auto">
        {tabs.map((t) => <TabsTrigger key={t.value} value={t.value}>{t.label}</TabsTrigger>)}
      </TabsList>
      {tabs.map((t) => (
        <TabsContent key={t.value} value={t.value} className="min-w-0 space-y-3">
          {t.insight && <p className="text-sm text-muted-foreground">{t.insight}</p>}
          {t.content}
        </TabsContent>
      ))}
    </Tabs>
  )
}
