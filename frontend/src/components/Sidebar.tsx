import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  IconButton,
  Box,
  ListItemIcon,
  Avatar,
  Collapse,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import HomeIcon from "@mui/icons-material/Home";
import ForumIcon from "@mui/icons-material/Forum";
import SettingsIcon from "@mui/icons-material/Settings";
import ExpandLess from "@mui/icons-material/ExpandLess";
import ExpandMore from "@mui/icons-material/ExpandMore";
import GroupIcon from "@mui/icons-material/Group";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useModeratedCommunities } from "../hooks/useModeratedCommunities";
import { useState, useEffect } from "react";
import { doc, getDoc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import PersonIcon from "@mui/icons-material/Person";

interface Props {
  isOpen: boolean;
  toggleMenu: () => void;
}

export default function Sidebar({ isOpen, toggleMenu }: Props) {
  const { user } = useAuth();
  const { communities, loading } = useModeratedCommunities(user?.uid);
  const [openMyCommunities, setOpenMyCommunities] = useState(false);
  const [openFollowing, setOpenFollowing] = useState(false);
  const [followingUsers, setFollowingUsers] = useState<any[]>([]);
  const [loadingFollowing, setLoadingFollowing] = useState(true);

  // フォロー中のユーザーをリアルタイムで取得
  useEffect(() => {
    if (!user) {
      setFollowingUsers([]);
      setLoadingFollowing(false);
      return;
    }

    setLoadingFollowing(true);
    const userRef = doc(db, "users", user.uid);
    
    const unsubscribe = onSnapshot(userRef, async (userDoc) => {
      if (userDoc.exists()) {
        const following = userDoc.data().following || [];
        if (following.length > 0) {
          try {
            const usersData = await Promise.all(
              following.map(async (userId: string) => {
                const followUserDoc = await getDoc(doc(db, "users", userId));
                if (followUserDoc.exists()) {
                  const data = followUserDoc.data();
                  return {
                    uid: userId,
                    displayName: data.displayName || "ユーザー",
                    avatarUrl: data.avatarUrl || "",
                  };
                }
                return null;
              })
            );
            setFollowingUsers(usersData.filter(u => u !== null));
          } catch (error) {
            console.error("フォロー一覧取得エラー:", error);
            setFollowingUsers([]);
          }
        } else {
          setFollowingUsers([]);
        }
      } else {
        setFollowingUsers([]);
      }
      setLoadingFollowing(false);
    }, (error) => {
      console.error("フォロー一覧取得エラー:", error);
      setFollowingUsers([]);
      setLoadingFollowing(false);
    });

    return () => unsubscribe();
  }, [user]);

  // 共通のテキストスタイル
  const textProps = {
    primaryTypographyProps: {
      sx: {
        fontSize: "0.85rem",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
      },
    },
  };

  return (
    <Drawer
      anchor="left"
      open={isOpen}
      onClose={toggleMenu}
      PaperProps={{
        sx: {
          width: 240,
          backgroundColor: "#1e1e1e",
          color: "#fff",
        },
      }}
    >
      {/* 閉じるボタン */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          px: 2,
          py: 1,
          borderBottom: "1px solid #444",
        }}
      >
        <IconButton onClick={toggleMenu} sx={{ color: "#fff" }}>
          <CloseIcon />
        </IconButton>
      </Box>

      <List>
        {/* Home */}
        <ListItem disablePadding>
          <ListItemButton component={Link} to="/" onClick={toggleMenu}>
            <ListItemIcon sx={{ color: "#bbb", minWidth: 40 }}>
              <HomeIcon />
            </ListItemIcon>
            <ListItemText primary="ホーム" {...textProps} />
          </ListItemButton>
        </ListItem>

        {/* コミュニティー */}
        <ListItem disablePadding>
          <ListItemButton component={Link} to="/communities" onClick={toggleMenu}>
            <ListItemIcon sx={{ color: "#bbb", minWidth: 40 }}>
              <GroupIcon />
            </ListItemIcon>
            <ListItemText primary="コミュニティー" {...textProps} />
          </ListItemButton>
        </ListItem>

        {/* フォロー中 */}
        {user && (
          <ListItem disablePadding>
            <ListItemButton onClick={() => setOpenFollowing(!openFollowing)}>
              <ListItemIcon sx={{ color: "#bbb", minWidth: 40 }}>
                <PersonIcon />
              </ListItemIcon>
              <ListItemText primary="フォロー中" {...textProps} />
              {openFollowing ? <ExpandLess /> : <ExpandMore />}
            </ListItemButton>
          </ListItem>
        )}

        {/* フォロー中展開部分 */}
        {user && (
          <Collapse in={openFollowing} timeout="auto" unmountOnExit>
            <List component="div" disablePadding>
              {!loadingFollowing && followingUsers.length > 0 ? (
                followingUsers.map((followUser) => (
                  <ListItem disablePadding key={followUser.uid} sx={{ pl: 4 }}>
                    <ListItemButton
                      component={Link}
                      to={`/user/${followUser.uid}`}
                      onClick={toggleMenu}
                    >
                      <ListItemIcon sx={{ color: "#bbb", minWidth: 40 }}>
                        <Avatar src={followUser.avatarUrl} sx={{ width: 24, height: 24 }} />
                      </ListItemIcon>
                      <ListItemText primary={followUser.displayName} {...textProps} />
                    </ListItemButton>
                  </ListItem>
                ))
              ) : !loadingFollowing ? (
                <ListItem sx={{ pl: 4 }}>
                  <ListItemText primary="フォロー中のユーザーがいません" sx={{ color: "#777" }} {...textProps} />
                </ListItem>
              ) : (
                <ListItem sx={{ pl: 4 }}>
                  <ListItemText primary="読み込み中..." sx={{ color: "#777" }} {...textProps} />
                </ListItem>
              )}
            </List>
          </Collapse>
        )}

        {/* マイコミュニティー */}
        <ListItem disablePadding>
          <ListItemButton onClick={() => setOpenMyCommunities(!openMyCommunities)}>
            <ListItemIcon sx={{ color: "#bbb", minWidth: 40 }}>
              <ForumIcon />
            </ListItemIcon>
            <ListItemText primary="Myコミュニティー" {...textProps} />
            {openMyCommunities ? <ExpandLess /> : <ExpandMore />}
          </ListItemButton>
        </ListItem>

        {/* 展開部分 */}
        <Collapse in={openMyCommunities} timeout="auto" unmountOnExit>
          <List component="div" disablePadding>
            {/* Create Community */}
            <ListItem disablePadding sx={{ pl: 4 }}>
              <ListItemButton
                component={Link}
                to="/create-community"
                onClick={toggleMenu}
              >
                <ListItemIcon sx={{ color: "#bbb", minWidth: 40 }}>
                  <AddCircleOutlineIcon />
                </ListItemIcon>
                <ListItemText primary="コミュニティーを作成" {...textProps} />
              </ListItemButton>
            </ListItem>

            {/* Manage Communities */}
            <ListItem disablePadding sx={{ pl: 4 }}>
              <ListItemButton
                component={Link}
                to="/manage-communities"
                onClick={toggleMenu}
              >
                <ListItemIcon sx={{ color: "#bbb", minWidth: 40 }}>
                  <SettingsIcon />
                </ListItemIcon>
                <ListItemText primary="設定" {...textProps} />
              </ListItemButton>
            </ListItem>

            {/* 自分のコミュニティー */}
            {(() => {
              const myCommunities = communities.filter(c => c.hostId === user?.uid);
              return myCommunities.length > 0 && (
                <>
                  <ListItem sx={{ pl: 4, pt: 2 }}>
                    <ListItemText 
                      primary="自分のコミュニティー" 
                      sx={{ color: "#999", fontSize: "0.875rem" }} 
                      {...textProps} 
                    />
                  </ListItem>
                  {myCommunities.map((c) => (
                    <ListItem disablePadding key={c.slug} sx={{ pl: 6 }}>
                      <ListItemButton
                        component={Link}
                        to={`/r/${c.slug}`}
                        onClick={toggleMenu}
                      >
                        <ListItemIcon sx={{ color: "#bbb", minWidth: 40 }}>
                          {c.iconUrl ? (
                            <Avatar src={c.iconUrl} sx={{ width: 24, height: 24 }} />
                          ) : (
                            <ForumIcon fontSize="small" />
                          )}
                        </ListItemIcon>
                        <ListItemText primary={`@${c.slug}`} {...textProps} />
                      </ListItemButton>
                    </ListItem>
                  ))}
                </>
              );
            })()}

            {/* 参加中のコミュニティー */}
            {(() => {
              const joinedCommunities = communities.filter(c => c.hostId !== user?.uid);
              return joinedCommunities.length > 0 && (
                <>
                  <ListItem sx={{ pl: 4, pt: 2 }}>
                    <ListItemText 
                      primary="参加中のコミュニティー" 
                      sx={{ color: "#999", fontSize: "0.875rem" }} 
                      {...textProps} 
                    />
                  </ListItem>
                  {joinedCommunities.map((c) => (
                    <ListItem disablePadding key={c.slug} sx={{ pl: 6 }}>
                      <ListItemButton
                        component={Link}
                        to={`/r/${c.slug}`}
                        onClick={toggleMenu}
                      >
                        <ListItemIcon sx={{ color: "#bbb", minWidth: 40 }}>
                          {c.iconUrl ? (
                            <Avatar src={c.iconUrl} sx={{ width: 24, height: 24 }} />
                          ) : (
                            <ForumIcon fontSize="small" />
                          )}
                        </ListItemIcon>
                        <ListItemText primary={`@${c.slug}`} {...textProps} />
                      </ListItemButton>
                    </ListItem>
                  ))}
                </>
              );
            })()}

            {/* コミュニティがない場合 */}
            {!loading && communities.length === 0 && (
              <ListItem sx={{ pl: 4 }}>
                <ListItemText primary="なし" sx={{ color: "#777" }} {...textProps} />
              </ListItem>
            )}
          </List>
        </Collapse>
      </List>
    </Drawer>
  );
}
