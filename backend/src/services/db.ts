// backend/src/services/db.ts
import admin from "firebase-admin";
import dotenv from "dotenv";

dotenv.config();

if (!admin.apps.length) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;

  // Firebase認証情報が設定されている場合のみ初期化
  if (projectId && privateKey && clientEmail) {
    try {
      const serviceAccount = {
        projectId,
        privateKey,
        clientEmail,
      };

      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
      });
      console.log('✅ Firebase Admin initialized successfully');
    } catch (error) {
      console.error('❌ Firebase Admin initialization failed:', error);
      throw error;
    }
  } else {
    // 開発環境用: 認証情報なしでも起動できるようにする
    // ただし、実際にFirestoreを使うとエラーになります
    console.warn('⚠️  Firebase認証情報が設定されていません。Firebase機能は使用できません。');
    console.warn('⚠️  .envファイルに以下を設定してください:');
    console.warn('    FIREBASE_PROJECT_ID=eddit-32f49');
    console.warn('    FIREBASE_PRIVATE_KEY=your-private-key');
    console.warn('    FIREBASE_CLIENT_EMAIL=your-client-email');
    
    // ダミーのFirebaseアプリを初期化（エラーを防ぐため）
    admin.initializeApp({
      projectId: projectId || 'eddit-32f49',
    });
  }
}

export const db = admin.firestore();
