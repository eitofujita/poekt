// src/pages/Home.tsx
import { useEffect, useState } from "react";
import { 
  Box, 
  Typography, 
  Select, 
  MenuItem, 
  FormControl, 
  InputLabel, 
  TextField, 
  Chip,
  Paper,
  CircularProgress,
  Container
} from "@mui/material";
import { Post as PostCard } from "../components/Post";

type Post = {
  objectID: string;
  title?: string;
  content?: string;
  username?: string;
  avatarUrl?: string;
  communitySlug?: string;
  createdAt?: any;
  likes?: number;
  dislikes?: number;
  comments?: number;
  tags?: string[];
  uid?: string;
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

type SortOption = "newest" | "oldest" | "popular" | "unpopular";

export default function Home() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [sortedPosts, setSortedPosts] = useState<Post[]>([]);
  const [filteredPosts, setFilteredPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [tagFilter, setTagFilter] = useState("");
  const [availableTags, setAvailableTags] = useState<string[]>([]);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const response = await fetch(`${API_BASE_URL}/posts`);
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        setPosts(data);
        
        // 利用可能なタグを抽出
        const allTags = new Set<string>();
        data.forEach((post: Post) => {
          if (post.tags && Array.isArray(post.tags)) {
            post.tags.forEach(tag => allTags.add(tag));
          }
        });
        setAvailableTags(Array.from(allTags).sort());
      } catch (error) {
        console.error('Error fetching posts:', error);
        setPosts([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // タグフィルター処理
  useEffect(() => {
    let filtered = [...posts];
    if (tagFilter) {
      filtered = filtered.filter(post => 
        post.tags && post.tags.some(tag => 
          tag.toLowerCase().includes(tagFilter.toLowerCase())
        )
      );
    }
    setFilteredPosts(filtered);
  }, [posts, tagFilter]);

  // ソート処理
  useEffect(() => {
    const sorted = [...filteredPosts].sort((a, b) => {
      switch (sortBy) {
        case "newest":
          const dateA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt || 0).getTime();
          const dateB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt || 0).getTime();
          return dateB - dateA;
        case "oldest":
          const dateAOld = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt || 0).getTime();
          const dateBOld = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt || 0).getTime();
          return dateAOld - dateBOld;
        case "popular":
          const scoreA = (a.likes || 0) - (a.dislikes || 0);
          const scoreB = (b.likes || 0) - (b.dislikes || 0);
          return scoreB - scoreA;
        case "unpopular":
          const scoreAUn = (a.likes || 0) - (a.dislikes || 0);
          const scoreBUn = (b.likes || 0) - (b.dislikes || 0);
          return scoreAUn - scoreBUn;
        default:
          return 0;
      }
    });
    setSortedPosts(sorted);
  }, [filteredPosts, sortBy]);

  const formatTimestamp = (timestamp: any) => {
    if (!timestamp) return "";
    
    try {
      // Handle Firestore Timestamp
      if (timestamp.toDate) {
        return timestamp.toDate().toLocaleString();
      }
      
      // Handle regular Date object or string
      const date = new Date(timestamp);
      return date.toLocaleString();
    } catch (error) {
      console.error('Error formatting timestamp:', error);
      return "";
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        {/* ヘッダーセクション */}
        <Paper
          elevation={0}
          sx={{
            backgroundColor: "#1e1e1e",
            p: 3,
            mb: 3,
            borderRadius: 2,
            border: "1px solid #333",
          }}
        >
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
            <Typography 
              variant="h4" 
              sx={{ 
                fontWeight: 700,
                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              最新の投稿
            </Typography>
            <FormControl 
              sx={{ 
                minWidth: 180,
                "& .MuiOutlinedInput-root": {
                  backgroundColor: "#2c2c2c",
                }
              }} 
              size="small"
            >
              <InputLabel sx={{ color: "#bbb" }}>並び替え</InputLabel>
              <Select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                sx={{ 
                  color: "#fff",
                  "& .MuiOutlinedInput-notchedOutline": { borderColor: "#444" },
                  "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#667eea" },
                  "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "#667eea" },
                }}
                label="並び替え"
              >
                <MenuItem value="newest">新しい順</MenuItem>
                <MenuItem value="oldest">古い順</MenuItem>
                <MenuItem value="popular">人気順</MenuItem>
                <MenuItem value="unpopular">低評価順</MenuItem>
              </Select>
            </FormControl>
          </Box>
          
          <TextField
            fullWidth
            size="small"
            placeholder="タグでフィルター（例: vrchat）"
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            sx={{
              mb: 2,
              backgroundColor: "#2c2c2c",
              borderRadius: 1,
              "& .MuiOutlinedInput-root": {
                color: "#fff",
                "& fieldset": { borderColor: "#444" },
                "&:hover fieldset": { borderColor: "#667eea" },
                "&.Mui-focused fieldset": { borderColor: "#667eea" },
              },
              "& .MuiInputLabel-root": {
                color: "#bbb",
              },
            }}
          />
          
          {availableTags.length > 0 && (
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
              {availableTags.slice(0, 12).map((tag) => (
                <Chip
                  key={tag}
                  label={tag}
                  onClick={() => setTagFilter(tagFilter === tag ? "" : tag)}
                  size="small"
                  sx={{
                    backgroundColor: tagFilter === tag ? "#667eea" : "transparent",
                    color: tagFilter === tag ? "#fff" : "#667eea",
                    cursor: "pointer",
                    border: "1px solid #667eea",
                    "&:hover": {
                      backgroundColor: tagFilter === tag ? "#667eea" : "rgba(102, 126, 234, 0.1)",
                    },
                    transition: "all 0.2s ease",
                  }}
                />
              ))}
              {tagFilter && (
                <Chip
                  label="クリア"
                  onClick={() => setTagFilter("")}
                  size="small"
                  sx={{
                    backgroundColor: "transparent",
                    color: "#999",
                    cursor: "pointer",
                    border: "1px solid #666",
                    "&:hover": {
                      backgroundColor: "rgba(255, 255, 255, 0.05)",
                    },
                  }}
                />
              )}
            </Box>
          )}
        </Paper>
      </Box>

      {/* 投稿一覧は一時的に非表示 */}
      <Paper
        elevation={0}
        sx={{
          backgroundColor: "#1e1e1e",
          p: 6,
          textAlign: "center",
          borderRadius: 2,
          border: "1px solid #333",
        }}
      >
        <Typography variant="h6" sx={{ color: "#aaa", mb: 1 }}>
          投稿は一時的に非表示になっています
        </Typography>
        <Typography variant="body2" sx={{ color: "#666" }}>
          コミュニティページから投稿を確認できます
        </Typography>
      </Paper>
    </Container>
  );
}
