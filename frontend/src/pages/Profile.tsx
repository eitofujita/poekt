import { useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { db } from "../firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "../firebase";
import { updateProfile } from "firebase/auth";
import {
  Box,
  Typography,
  CircularProgress,
  Card,
  CardContent,
  Container,
  TextField,
  Button,
  Avatar,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import SaveIcon from "@mui/icons-material/Save";
import CancelIcon from "@mui/icons-material/Cancel";

// アバター画像のインポート
import avatar1 from "../assets/Code_Generated_Image.png";
import avatar2 from "../assets/Code_Generated_Image (1).png";
import avatar3 from "../assets/Code_Generated_Image (2).png";
import avatar4 from "../assets/anime.png";

const Profile = () => {
  const { user, loading } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [avatarDialogOpen, setAvatarDialogOpen] = useState(false);
  const [selectedAvatarUrl, setSelectedAvatarUrl] = useState<string | null>(null);

  const avatarOptions = [
    { name: "Avatar 1", url: avatar1 },
    { name: "Avatar 2", url: avatar2 },
    { name: "Avatar 3", url: avatar3 },
    { name: "Avatar 4", url: avatar4 },
  ];

  // プロフィール情報を取得
  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;
      
      try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setDisplayName(data.displayName || user.displayName || "");
          setBio(data.bio || "");
          setAvatarUrl(data.avatarUrl || user.photoURL || "");
        } else {
          setDisplayName(user.displayName || "");
          setAvatarUrl(user.photoURL || "");
        }
      } catch (error) {
        console.error("プロフィール取得エラー:", error);
      }
    };

    if (!loading && user) {
      fetchProfile();
    }
  }, [user, loading]);


  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setAvatarFile(null);
    setPreviewUrl(null);
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    try {
      let newAvatarUrl = avatarUrl;

      // アバター画像をアップロード
      if (avatarFile) {
        const avatarRef = ref(storage, `avatars/${user.uid}/${Date.now()}`);
        await uploadBytes(avatarRef, avatarFile);
        newAvatarUrl = await getDownloadURL(avatarRef);
      }

      // Firestoreに保存
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        displayName,
        bio,
        avatarUrl: newAvatarUrl,
        updatedAt: new Date(),
      });

      // Firebase Authのプロフィールも更新
      if (displayName !== user.displayName || newAvatarUrl !== user.photoURL) {
        await updateProfile(user, {
          displayName,
          photoURL: newAvatarUrl,
        });
      }

      // 選択されたアバター画像を使用（アセット画像の場合）
      if (selectedAvatarUrl) {
        newAvatarUrl = selectedAvatarUrl;
        // Firestoreに保存
        await updateDoc(userRef, {
          avatarUrl: newAvatarUrl,
        });
        // Firebase Authのプロフィールも更新
        await updateProfile(user, {
          photoURL: newAvatarUrl,
        });
      }

      setAvatarUrl(newAvatarUrl);
      setIsEditing(false);
      setAvatarFile(null);
      setPreviewUrl(null);
      setSelectedAvatarUrl(null);
      setAvatarDialogOpen(false);
    } catch (error) {
      console.error("プロフィール更新エラー:", error);
      alert("プロフィールの更新に失敗しました");
    }
  };

  const handleAvatarSelect = (avatarUrl: string) => {
    setSelectedAvatarUrl(avatarUrl);
    setPreviewUrl(avatarUrl);
    // ダイアログは閉じずに選択を保持
  };

  if (loading) {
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
        <Typography sx={{ ml: 2 }}>認証情報を確認中...</Typography>
      </Box>
    );
  }

  if (!user) {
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
        <Typography>ログインしていません。</Typography>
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
                src={previewUrl || avatarUrl}
                sx={{ width: 80, height: 80, mr: 3 }}
              />
              <Box sx={{ flex: 1 }}>
                {isEditing ? (
                  <>
                    <Button
                      variant="outlined"
                      size="small"
                      sx={{ mb: 2, mr: 1 }}
                      onClick={() => setAvatarDialogOpen(true)}
                    >
                      アバターを選択
                    </Button>
                    <input
                      accept="image/*"
                      style={{ display: "none" }}
                      id="avatar-upload"
                      type="file"
                      onChange={handleAvatarChange}
                    />
                    <label htmlFor="avatar-upload">
                      <Button
                        component="span"
                        variant="outlined"
                        size="small"
                        sx={{ mb: 2 }}
                      >
                        写真をアップロード
                      </Button>
                    </label>
                  </>
                ) : (
                  <Typography variant="h5" sx={{ fontWeight: "bold", mb: 1 }}>
                    {displayName || user.displayName || "ユーザー"}
                  </Typography>
                )}
              </Box>
              {!isEditing ? (
                <IconButton onClick={handleEdit} sx={{ color: "#fff" }}>
                  <EditIcon />
                </IconButton>
              ) : (
                <Box>
                  <IconButton onClick={handleSave} sx={{ color: "#4caf50", mr: 1 }}>
                    <SaveIcon />
                  </IconButton>
                  <IconButton onClick={handleCancel} sx={{ color: "#f44336" }}>
                    <CancelIcon />
                  </IconButton>
                </Box>
              )}
            </Box>

            {isEditing ? (
              <Box>
                <TextField
                  fullWidth
                  label="表示名"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  sx={{ mb: 2, backgroundColor: "#2c2c2c" }}
                  InputLabelProps={{ style: { color: "#bbb" } }}
                  InputProps={{ style: { color: "#fff" } }}
                />
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="自己紹介"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  sx={{ backgroundColor: "#2c2c2c" }}
                  InputLabelProps={{ style: { color: "#bbb" } }}
                  InputProps={{ style: { color: "#fff" } }}
                />
              </Box>
            ) : (
              <Typography variant="body2" sx={{ color: "#bbb", mb: 2 }}>
                {bio || "自己紹介がありません"}
              </Typography>
            )}
          </CardContent>
        </Card>
      </Container>

      {/* アバター選択ダイアログ */}
      <Dialog open={avatarDialogOpen} onClose={() => setAvatarDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ color: "#fff", backgroundColor: "#1e1e1e" }}>
          アバターを選択
        </DialogTitle>
        <DialogContent sx={{ backgroundColor: "#1e1e1e" }}>
          <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 2, mt: 1 }}>
            {avatarOptions.map((avatar, index) => (
              <Box
                key={index}
                onClick={() => handleAvatarSelect(avatar.url)}
                sx={{
                  cursor: "pointer",
                  border: selectedAvatarUrl === avatar.url ? "3px solid #4dabf5" : "1px solid #444",
                  borderRadius: 2,
                  p: 1,
                  "&:hover": { borderColor: "#4dabf5" },
                }}
              >
                <img
                  src={avatar.url}
                  alt={avatar.name}
                  style={{ width: "100%", height: "auto", borderRadius: "8px" }}
                />
              </Box>
            ))}
          </Box>
        </DialogContent>
        <DialogActions sx={{ backgroundColor: "#1e1e1e" }}>
          <Button 
            onClick={() => {
              setAvatarDialogOpen(false);
              setSelectedAvatarUrl(null);
              setPreviewUrl(avatarUrl);
            }} 
            sx={{ color: "#fff" }}
          >
            キャンセル
          </Button>
          <Button 
            onClick={() => {
              if (selectedAvatarUrl) {
                setAvatarDialogOpen(false);
              }
            }} 
            variant="contained"
            disabled={!selectedAvatarUrl}
            sx={{ color: "#fff" }}
          >
            選択
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Profile;
