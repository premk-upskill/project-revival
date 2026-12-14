import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  GraduationCap,
  Plus,
  Trash2,
  CheckCircle2,
  UserCheck,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useProfile } from "@/lib/auth";
import { fetchMasterSkills, fetchUserSkills, addUserSkill, removeUserSkill } from "@/lib/skills";
import { isDemoMode, saveDemoProfile } from "@/lib/mock-data";
import { SkillVerification } from "@/components/profile/SkillVerification";
import { AvatarUpload } from "@/components/profile/AvatarUpload";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "My Profile & Skills — TRADEOFF" },
      { name: "description", content: "Manage skills you teach and want to learn." },
      { property: "og:title", content: "My Profile & Skills — TRADEOFF" },
      { property: "og:description", content: "Manage skills you teach and want to learn." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const queryClient = useQueryClient();

  // Profile Form State
  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [headline, setHeadline] = useState(profile?.headline || "");
  const [bio, setBio] = useState(profile?.bio || "");
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [newTeachingSkill, setNewTeachingSkill] = useState<string | undefined>();

  // Skill Addition State
  const [selectedSkillId, setSelectedSkillId] = useState("");
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [skillType, setSkillType] = useState<"teach" | "learn">("teach");
  const [proficiency, setProficiency] = useState<"beginner" | "intermediate" | "advanced">(
    "intermediate",
  );

  const { data: masterSkills = [] } = useQuery({
    queryKey: ["masterSkills"],
    queryFn: fetchMasterSkills,
  });

  const { data: userSkills = [], isLoading: isLoadingSkills } = useQuery({
    queryKey: ["userSkills", user?.id],
    queryFn: () => (user ? fetchUserSkills(user.id) : []),
    enabled: !!user,
  });

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    masterSkills.forEach((s) => counts.set(s.category, (counts.get(s.category) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [masterSkills]);

  const filteredSkills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return masterSkills.filter(
      (s) =>
        (category === "all" || s.category === category) &&
        (!q || s.name.toLowerCase().includes(q)) &&
        !userSkills.some((u) => u.skill_id === s.id && u.type === skillType),
    );
  }, [masterSkills, category, search, userSkills, skillType]);

  const addSkillMutation = useMutation({
    mutationFn: async () => {
      if (!user || !selectedSkillId) return;
      return addUserSkill({
        userId: user.id,
        skillId: selectedSkillId,
        type: skillType,
        proficiency,
      });
    },
    onSuccess: (id) => {
      if (skillType === "teach") setNewTeachingSkill(id);
      queryClient.invalidateQueries({ queryKey: ["userSkills", user?.id] });
      setSelectedSkillId("");
      setSearch("");
      toast.success("Skill added successfully!");
    },
    onError: (err: Error) => {
      toast.error(
        err.message.includes("unique") ? "You already added this skill." : "Failed to add skill.",
      );
    },
  });

  const removeSkillMutation = useMutation({
    mutationFn: removeUserSkill,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["userSkills", user?.id] });
      toast.success("Skill removed");
    },
  });

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setIsSavingProfile(true);
    try {
      if (isDemoMode()) {
        saveDemoProfile({ full_name: fullName, headline, bio });
        queryClient.invalidateQueries({ queryKey: ["profile", user.id] });
        toast.success("Profile updated successfully!");
        setIsSavingProfile(false);
        return;
      }
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName,
          headline,
          bio,
        })
        .eq("id", user.id);
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["profile", user.id] });
      toast.success("Profile updated successfully!");
    } catch {
      toast.error("Failed to update profile");
    } finally {
      setIsSavingProfile(false);
    }
  }

  const teachSkills = userSkills.filter((s) => s.type === "teach");
  const learnSkills = userSkills.filter((s) => s.type === "learn");

  return (
    <main className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-extrabold text-foreground">Profile & Skills Setup</h1>
        <p className="mt-1 text-muted-foreground">
          Define what you can teach and what you want to learn to get matched with peers.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Personal Details */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-primary" /> Bio & Info
            </CardTitle>
            <CardDescription>Tell other learners about your background.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              {user && (
                <AvatarUpload
                  userId={user.id}
                  name={profile?.full_name ?? fullName}
                  avatarUrl={profile?.avatar_url ?? null}
                />
              )}
              <div>
                <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Full Name
                </label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </div>
              <div>
                <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Headline
                </label>
                <Input
                  value={headline}
                  placeholder="e.g. Senior Frontend Dev & UI Enthusiast"
                  onChange={(e) => setHeadline(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Bio
                </label>
                <Textarea
                  rows={4}
                  value={bio}
                  placeholder="A quick note about your passion and learning goals..."
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={isSavingProfile} className="w-full">
                {isSavingProfile ? "Saving..." : "Save Details"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Skill Management */}
        <div className="space-y-6 lg:col-span-2">
          {/* Add Skill Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" /> Add a Skill
              </CardTitle>
              <CardDescription>Choose a skill from our catalog and categorize it.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    1. Category
                  </label>
                  <Select
                    value={category}
                    onValueChange={(v) => {
                      setCategory(v);
                      setSelectedSkillId("");
                    }}
                  >
                    <SelectTrigger aria-label="Category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All categories ({masterSkills.length})</SelectItem>
                      {categories.map(([c, n]) => (
                        <SelectItem key={c} value={c}>
                          {c} ({n})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    2. Search
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      className="pl-9"
                      aria-label="Search skills"
                      placeholder="Search skills (e.g. React, Figma)..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                3. Pick a skill
              </label>
              <div className="mb-4 mt-1 max-h-56 overflow-y-auto rounded-lg border border-border p-2">
                {filteredSkills.length === 0 ? (
                  <p className="p-3 text-center text-sm text-muted-foreground">
                    No matching skills found in this category.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {filteredSkills.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedSkillId(s.id)}
                        aria-pressed={selectedSkillId === s.id}
                        className={`rounded-full border px-3 py-1 text-sm transition ${selectedSkillId === s.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/50"}`}
                      >
                        {s.name}
                        {category === "all" && (
                          <span className="ml-1 text-xs opacity-70">· {s.category}</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Type
                  </label>
                  <Select
                    value={skillType}
                    onValueChange={(v) => setSkillType(v as "teach" | "learn")}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="teach">I Can Teach</SelectItem>
                      <SelectItem value="learn">I Want to Learn</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Proficiency
                  </label>
                  <Select
                    value={proficiency}
                    onValueChange={(value) => {
                      if (
                        value === "beginner" ||
                        value === "intermediate" ||
                        value === "advanced"
                      ) {
                        setProficiency(value);
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beginner">Beginner</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="advanced">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {skillType === "teach" && (
                <p className="mt-4 text-sm text-muted-foreground">
                  After adding a teaching skill, submit a certificate or public proof for AI review.
                  You can still teach while your skill is unverified.
                </p>
              )}
              <Button
                onClick={() => addSkillMutation.mutate()}
                disabled={!selectedSkillId || addSkillMutation.isPending}
                className="mt-4 w-full"
              >
                Add to My Skills
              </Button>
            </CardContent>
          </Card>

          {/* Current Skills Lists */}
          <div className="grid gap-6 sm:grid-cols-2">
            {/* Skills I Teach */}
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-bold text-primary">
                  <GraduationCap className="h-5 w-5" /> Skills I Teach ({teachSkills.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {isLoadingSkills ? (
                  <p className="text-xs text-muted-foreground">Loading skills...</p>
                ) : teachSkills.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No teaching skills added yet.</p>
                ) : (
                  teachSkills.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-lg border border-border bg-card p-3 shadow-sm"
                    >
                      <div>
                        <p className="text-sm font-semibold">{s.skills.name}</p>
                        <Badge variant="outline" className="mt-1 gap-1.5 text-[10px] capitalize">
                          <span
                            className="flex gap-0.5"
                            aria-label={`${s.proficiency} proficiency`}
                          >
                            {[0, 1, 2].map((dot) => (
                              <span
                                key={dot}
                                className={`h-1.5 w-1.5 rounded-full ${dot < (s.proficiency === "beginner" ? 1 : s.proficiency === "intermediate" ? 2 : 3) ? "bg-primary" : "bg-muted-foreground/25"}`}
                              />
                            ))}
                          </span>
                          {s.proficiency}
                        </Badge>
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => removeSkillMutation.mutate(s.id)}
                        className="h-8 w-8 text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      {user && (
                        <SkillVerification
                          skillId={s.id}
                          skillName={s.skills.name}
                          userId={user.id}
                          status={s.verification_status}
                          feedback={s.ai_feedback}
                          initiallyOpen={newTeachingSkill === s.id}
                        />
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Skills I Want to Learn */}
            <Card className="border-secondary bg-secondary/10">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-bold text-foreground">
                  <BookOpen className="h-5 w-5 text-primary" /> Skills I Want to Learn (
                  {learnSkills.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {isLoadingSkills ? (
                  <p className="text-xs text-muted-foreground">Loading skills...</p>
                ) : learnSkills.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No learning skills added yet.</p>
                ) : (
                  learnSkills.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-lg border border-border bg-card p-3 shadow-sm"
                    >
                      <div>
                        <p className="text-sm font-semibold">{s.skills.name}</p>
                        <Badge variant="secondary" className="mt-1 gap-1.5 text-[10px] capitalize">
                          <span className="flex gap-0.5" aria-label={`${s.proficiency} target`}>
                            {[0, 1, 2].map((dot) => (
                              <span
                                key={dot}
                                className={`h-1.5 w-1.5 rounded-full ${dot < (s.proficiency === "beginner" ? 1 : s.proficiency === "intermediate" ? 2 : 3) ? "bg-primary" : "bg-muted-foreground/25"}`}
                              />
                            ))}
                          </span>
                          Target: {s.proficiency}
                        </Badge>
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => removeSkillMutation.mutate(s.id)}
                        className="h-8 w-8 text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
