import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpen, GraduationCap, Plus, Trash2, CheckCircle2, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useProfile } from "@/lib/auth";
import { fetchMasterSkills, fetchUserSkills, addUserSkill, removeUserSkill } from "@/lib/skills";
import { isDemoMode, saveDemoProfile } from "@/lib/mock-data";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "My Profile & Skills — TRADEOFF" },
      { name: "description", content: "Manage skills you teach and want to learn." },
      { property: "og:title", content: "My Profile & Skills — TRADEOFF" },
      { property: "og:description", content: "Manage skills you teach and want to learn." },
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

  // Skill Addition State
  const [selectedSkillId, setSelectedSkillId] = useState("");
  const [skillType, setSkillType] = useState<"teach" | "learn">("teach");
  const [proficiency, setProficiency] = useState<"beginner" | "intermediate" | "advanced">("intermediate");

  const { data: masterSkills = [] } = useQuery({
    queryKey: ["masterSkills"],
    queryFn: fetchMasterSkills,
  });

  const { data: userSkills = [], isLoading: isLoadingSkills } = useQuery({
    queryKey: ["userSkills", user?.id],
    queryFn: () => (user ? fetchUserSkills(user.id) : []),
    enabled: !!user,
  });

  const addSkillMutation = useMutation({
    mutationFn: async () => {
      if (!user || !selectedSkillId) return;
      await addUserSkill({
        userId: user.id,
        skillId: selectedSkillId,
        type: skillType,
        proficiency,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["userSkills", user?.id] });
      setSelectedSkillId("");
      toast.success("Skill added successfully!");
    },
    onError: (err: Error) => {
      toast.error(err.message.includes("unique") ? "You already added this skill." : "Failed to add skill.");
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
              <div>
                <label className="text-xs font-semibold text-muted-foreground">Full Name</label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground">Headline</label>
                <Input
                  value={headline}
                  placeholder="e.g. Senior Frontend Dev & UI Enthusiast"
                  onChange={(e) => setHeadline(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground">Bio</label>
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
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-muted-foreground">Select Skill</label>
                  <Select value={selectedSkillId} onValueChange={setSelectedSkillId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose skill..." />
                    </SelectTrigger>
                    <SelectContent>
                      {masterSkills.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name} ({s.category})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-muted-foreground">Type</label>
                  <Select value={skillType} onValueChange={(v) => setSkillType(v as "teach" | "learn")}>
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
                  <label className="text-xs font-semibold text-muted-foreground">Proficiency</label>
                  <Select value={proficiency} onValueChange={(v) => setProficiency(v as any)}>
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
                      className="flex items-center justify-between rounded-lg border border-border bg-card p-3 shadow-sm"
                    >
                      <div>
                        <p className="text-sm font-semibold">{s.skills.name}</p>
                        <Badge variant="outline" className="mt-1 text-[10px] capitalize">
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
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Skills I Want to Learn */}
            <Card className="border-secondary bg-secondary/10">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-bold text-foreground">
                  <BookOpen className="h-5 w-5 text-primary" /> Skills I Want to Learn ({learnSkills.length})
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
                        <Badge variant="secondary" className="mt-1 text-[10px] capitalize">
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
