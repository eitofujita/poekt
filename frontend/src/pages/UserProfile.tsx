import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { db } from "../firebase";
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove, collection, query, where, getDocs } from "firebase/firestore";
import {
  Box,
  Typography,
  CircularProgress,
  Card,
  CardContent,
  Container,
  Avatar,
  Button,
  IconButton,
} from "@mui/material";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import PersonRemoveIcon from "@mui/icons-material/PersonRemove";
import { Post as PostCard } from "../components/Post";

type Post = {
  id: string;
  title: string;
  content: string;
};

const UserProfile = () => {
  const { userId } = useParams<{ userId: string }>();
  const { user: currentUser, loading } = useAuth();
  const [profileUser, setProfileUser] = useState<any>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isFetching, setIsFetching] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);

  // プロフィール情報を取得
  useEffect(() => {
    const fetchProfile = async () => {
      if (!userId) return;
      
      try {
        const userDoc = await getDoc(doc(db, "users", userId));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setProfileUser({
            uid: userId,
            displayName: data.displayName || "",
            bio: data.bio || "",
            avatarUrl: data.avatarUrl || "",
          });
        } else {
          // Firestoreにない場合はFirebase Authから取得を試みる
          setProfileUser({
            uid: userId,
            displayName: "ユーザー",
            bio: "",
            avatarUrl: "",
          });
        }
      } catch (error) {
        console.error("プロフィール取得エラー:", error);
      } finally {
        setLoadingProfile(false);
      }
    };

    fetchProfile();
  }, [userId]);

  // フォロー状態を確認
  useEffect(() => {
    if (!currentUser || !userId || currentUser.uid === userId) return;
    
    const checkFollowing = async () => {
      const userDoc = await getDoc(doc(db, "users", currentUser.uid));
      if (userDoc.exists()) {
        const following = userDoc.data().following || [];
        setIsFollowing(following.includes(userId));
      }
    };
    checkFollowing();
  }, [currentUser, userId]);

  // 投稿を取得
  useEffect(() => {
    const fetchPosts = async () => {
      if (!userId) return;

      try {
        const q = query(
          collection(db, "posts"),
          where("uid", "==", userId)
        );
        const querySnapshot = await getDocs(q);

        const userPosts: Post[] = querySnapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            title: data.title ?? "(タイトルなし)",
            content: data.content ?? "(内容なし)",
          };
        });

        setPosts(userPosts);
      } catch (error) {
        console.error("投稿の取得に失敗しました:", error);
      } finally {
        setIsFetching(false);
      }
    };

    if (userId) {
      fetchPosts();
    }
  }, [userId]);

  // フォロー/アンフォロー処理
  const handleFollow = async () => {
    if (!currentUser || !userId || currentUser.uid === userId) return;
    
    const userRef = doc(db, "users", currentUser.uid);
    const userDoc = await getDoc(userRef);
    
    if (userDoc.exists()) {
      const following = userDoc.data().following || [];
      if (isFollowing) {
        await updateDoc(userRef, {
          following: arrayRemove(userId),
        });
        setIsFollowing(false);
      } else {
        await updateDoc(userRef, {
          following: arrayUnion(userId),
        });
        setIsFollowing(true);
      }
    } else {
      await updateDoc(userRef, {
        following: [userId],
      }, { merge: true });
      setIsFollowing(true);
    }
  };

  if (loading || loadingProfile) {
    return (
      <Box
        sx={{
          backgroundColor: "#121212",
          color: "#fff",
          height: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress color="inherit" />
        <Typography sx={{ ml: 2 }}>読み込み中...</Typography>
      </Box>
    );
  }

  if (!profileUser) {
    return (
      <Box
        sx={{
          backgroundColor: "#121212",
          color: "#fff",
          height: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Typography>ユーザーが見つかりません。</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ backgroundColor: "#121212", minHeight: "100vh", py: 4 }}>
      <Container maxWidth="md">
        {/* プロフィールセクション */}
        <Card
          sx={{
            backgroundColor: "#1e1e1e",
            color: "#fff",
            mb: 4,
            borderRadius: 2,
            boxShadow: 6,
          }}
        >
          <CardContent>
            <Box sx={{ display: "flex", alignItems: "center", mb: 3 }}>
              <Avatar
                src={profileUser.avatarUrl}
                sx={{ width: 80, height: 80, mr: 3 }}
              >
                {!profileUser.avatarUrl && profileUser.displayName.charAt(0).toUpperCase()}
              </Avatar>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h5" sx={{ fontWeight: "bold", mb: 1 }}>
                  {profileUser.displayName || "ユーザー"}
                </Typography>
                {currentUser && currentUser.uid !== userId && (
                  <Button
                    variant={isFollowing ? "outlined" : "contained"}
                    startIcon={isFollowing ? <PersonRemoveIcon /> : <PersonAddIcon />}
                    onClick={handleFollow}
                    sx={{ mt: 1 }}
                  >
                    {isFollowing ? "フォロー解除" : "フォロー"}
                  </Button>
                )}
              </Box>
            </Box>

            <Typography variant="body2" sx={{ color: "#bbb", mb: 2 }}>
              {profileUser.bio || "自己紹介がありません"}
            </Typography>
          </CardContent>
        </Card>

        <Typography
          variant="h5"
          sx={{ color: "#fff", fontWeight: "bold", mb: 4 }}
        >
          {profileUser.displayName} の投稿
        </Typography>

        {isFetching ? (
          <Typography sx={{ color: "#ccc" }}>投稿を読み込み中...</Typography>
        ) : posts.length === 0 ? (
          <Typography sx={{ color: "#ccc" }}>投稿が見つかりません。</Typography>
        ) : (
          posts.map((post) => (
            <Card
              key={post.id}
              sx={{
                backgroundColor: "#1e1e1e",
                color: "#fff",
                mb: 3,
                borderRadius: 2,
                boxShadow: 6,
              }}
            >
              <CardContent>
                <Typography variant="h6" sx={{ mb: 1 }}>
                  {post.title}
                </Typography>
                <Typography variant="body1">{post.content}</Typography>
              </CardContent>
            </Card>
          ))
        )}
      </Container>
    </Box>
  );
};

export default UserProfile;

