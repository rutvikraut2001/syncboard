"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { User, Hash, Rocket, Users, Zap, Lock } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { useUserStore } from "@/stores/user-store";
import { DEFAULT_BOARD_ID } from "@/lib/constants";

const features = [
  {
    icon: Users,
    title: "Real-time Collaboration",
    description: "See teammates cursors and edits live",
  },
  {
    icon: Zap,
    title: "Instant Updates",
    description: "Changes sync across all devices instantly",
  },
  {
    icon: Lock,
    title: "Session Persistence",
    description: "Your session is saved automatically",
  },
  {
    icon: Rocket,
    title: "Smooth Animations",
    description: "Beautiful, fluid UI interactions",
  },
];

export function LoginForm() {
  const [username, setUsername] = useState("");
  const [boardId, setBoardId] = useState(DEFAULT_BOARD_ID);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const login = useUserStore((s) => s.login);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !boardId.trim()) return;

    setIsLoading(true);

    // Small delay for visual feedback
    await new Promise((r) => setTimeout(r, 500));

    login(username.trim(), boardId.trim());
    router.push(`/board/${boardId.trim()}`);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", delay: 0.2 }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl aurora-gradient mb-4"
          >
            <Rocket className="w-8 h-8 text-white" />
          </motion.div>
          <h1 className="text-3xl font-bold text-text-stellar">Task Board</h1>
          <p className="text-text-lunar mt-2">
            Collaborative task management with a cosmic twist
          </p>
        </div>

        {/* Form */}
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          onSubmit={handleSubmit}
          className="glass-strong rounded-[var(--radius-xl)] p-6 space-y-5"
        >
          <Input
            label="Username"
            placeholder="Enter your name"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            leftIcon={<User className="w-4 h-4" />}
            autoFocus
            required
          />

          <Input
            label="Board ID"
            placeholder="demo-board"
            value={boardId}
            onChange={(e) => setBoardId(e.target.value)}
            leftIcon={<Hash className="w-4 h-4" />}
            required
          />

          <Button
            type="submit"
            className="w-full"
            size="lg"
            isLoading={isLoading}
            rightIcon={<Rocket className="w-4 h-4" />}
          >
            Launch into Board
          </Button>
        </motion.form>

        {/* Features */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="grid grid-cols-2 gap-4 mt-8"
        >
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 + index * 0.1 }}
              className="p-4 rounded-[var(--radius-lg)] bg-nebula-deep/50 border border-[var(--border-subtle)]"
            >
              <feature.icon className="w-5 h-5 text-aurora-start mb-2" />
              <h3 className="text-sm font-medium text-text-stellar">
                {feature.title}
              </h3>
              <p className="text-xs text-text-dim mt-1">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </motion.div>
    </div>
  );
}
