"use client";

import { useMemo, useState } from "react";
import { BookOpen, Save } from "lucide-react";
import { api } from "@/lib/api/client";
import type { Course } from "@/lib/api/models";
import { useApiMutation } from "@/lib/api/use-api-mutation";
import { useList } from "@/lib/api/use-list";
import { PageHeader } from "@/components/portal/page-header";
import { LoadingRows } from "@/components/shared/loading-rows";
import { SearchInput, matches } from "@/components/shared/search-input";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useTrainingPartner } from "./use-training-partner";

// The courses a TP trains in, picked from the catalogue (client, 2026-12-24). A batch is created for one of
// them, and its course code goes into the batch ABN.
export function CoursesPage() {
  const { tpId, profile } = useTrainingPartner();
  const courses = useList<Course>("/course/course");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<Set<string> | null>(null);
  const saved = useMemo(() => new Set(profile.data?.courses ?? []), [profile.data?.courses]);
  const selected = draft ?? saved;
  const changed = draft !== null && (draft.size !== saved.size || [...draft].some((name) => !saved.has(name)));
  const save = useApiMutation((names: string[]) => api.put(`/tp/${tpId}/course-selection`, { courses: names }), "Courses saved");

  const bySector = useMemo(() => {
    const groups = new Map<string, Course[]>();
    for (const course of courses.data ?? []) {
      if (!matches(search, course.courseName, course.courseCode, course.sectorName)) continue;
      const key = course.sectorName || "Other";
      groups.set(key, [...(groups.get(key) ?? []), course]);
    }
    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [courses.data, search]);

  const toggle = (name: string, on: boolean) => {
    const next = new Set(selected);
    if (on) next.add(name);
    else next.delete(name);
    setDraft(next);
  };

  return (
    <>
      <PageHeader
        title="Courses"
        description="Choose the courses you train in. You can create batches only for these courses; the course code becomes part of the batch ABN."
        actions={
          <Button
            disabled={!changed || save.isPending || !tpId}
            onClick={async () => {
              await save.mutateAsync([...selected]);
              setDraft(null);
            }}
          >
            <Save />
            Save courses ({selected.size})
          </Button>
        }
      />
      <div className="mb-4 max-w-sm">
        <SearchInput value={search} onChange={setSearch} placeholder="Search course, code or sector…" />
      </div>
      {courses.isLoading || profile.isLoading ? (
        <LoadingRows />
      ) : (courses.data ?? []).length === 0 ? (
        <EmptyState icon={BookOpen} title="No courses yet" description="The awarding body has not added any courses. Please contact the admin." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {bySector.map(([sector, list]) => (
            <Card key={sector}>
              <CardHeader>
                <CardTitle className="text-base">{sector}</CardTitle>
                <CardDescription>{list.filter((course) => selected.has(course.courseName)).length} of {list.length} selected</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {list.map((course) => (
                  <label key={course._id} className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 hover:bg-muted/40">
                    <input type="checkbox" checked={selected.has(course.courseName)} onChange={(event) => toggle(course.courseName, event.target.checked)} className="mt-0.5 size-4 accent-primary" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{course.courseName}</span>
                      <span className="block text-xs text-muted-foreground">
                        {course.courseCode}
                        {course.duration ? ` · ${course.duration} hours` : ""}
                      </span>
                    </span>
                    {saved.has(course.courseName) && <Badge variant="secondary">Selected</Badge>}
                  </label>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
