import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import {
  useCommunityControllerCreateComment,
  useCommunityControllerGetComments,
  useCommunityControllerGetPost,
  useCommunityControllerLikePost,
  useCommunityControllerReportPost,
  useCommunityControllerSavePost,
} from '@/src/api/generated/api';
import { useAuth } from '@/src/contexts/AuthContext';
import { LoadingScreen } from '@/src/components/LoadingScreen';
import { LivingThemeBackdrop } from '@/src/components/LivingThemeBackdrop';
import { SmoothModalSheet, SpringButton, triggerHaptic } from '@/src/components/MotionKit';
import type { CommentResponseDto } from '@/src/api/generated/schemas';
import { customFetch } from '@/src/api/customFetch';

export default function PostDetailScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { postId = '', focusComment = '' } = useLocalSearchParams();
  const commentInputRef = useRef<TextInput>(null);
  const pid = String(postId);
  const { user: me } = useAuth();

  const { data: post, isLoading, refetch: refetchPost } = useCommunityControllerGetPost(pid, {
    query: { enabled: !!pid },
  });
  const { data: commentsData, refetch: refetchComments } = useCommunityControllerGetComments(
    pid,
    { page: 1, limit: 50 },
    { query: { enabled: !!pid } },
  );
  const likeMutation = useCommunityControllerLikePost();
  const saveMutation = useCommunityControllerSavePost();
  const commentMutation = useCommunityControllerCreateComment();
  const reportMutation = useCommunityControllerReportPost();

  const [commentText, setCommentText] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editContent, setEditContent] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  const isPostAuthor = me?.id === post?.authorId;
  const isAdmin = me?.isAdmin === true;
  const canModifyPost = isPostAuthor || isAdmin;

  useEffect(() => {
    if (focusComment === '1') {
      const timer = setTimeout(() => commentInputRef.current?.focus(), 350);
      return () => clearTimeout(timer);
    }
  }, [focusComment]);

  const handleLike = () => {
    triggerHaptic('light');
    const detailKey = [`/api/community/posts/${pid}`];
    const prevDetail = queryClient.getQueryData<any>(detailKey);
    queryClient.setQueryData<any>(detailKey, (old: any) => {
      if (!old) return old;
      const nextLiked = !old.isLiked;
      return {
        ...old,
        isLiked: nextLiked,
        likesCount: Math.max(0, (old.likesCount ?? 0) + (nextLiked ? 1 : -1)),
      };
    });
    likeMutation.mutate(
      { postId: pid },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: detailKey });
          void queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
        },
        onError: () => {
          if (prevDetail) queryClient.setQueryData(detailKey, prevDetail);
        },
      },
    );
  };

  const handleSave = () => {
    triggerHaptic('selection');
    const detailKey = [`/api/community/posts/${pid}`];
    const prevDetail = queryClient.getQueryData<any>(detailKey);
    queryClient.setQueryData<any>(detailKey, (old: any) => {
      if (!old) return old;
      return { ...old, isSaved: !old.isSaved };
    });
    saveMutation.mutate(
      { postId: pid },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: detailKey });
          void queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
          void queryClient.invalidateQueries({ queryKey: ['/api/community/saved'] });
        },
        onError: () => {
          if (prevDetail) queryClient.setQueryData(detailKey, prevDetail);
        },
      },
    );
  };

  const handleComment = () => {
    if (!commentText.trim()) return;
    commentMutation.mutate(
      { postId: pid, data: { content: commentText.trim() } },
      {
        onSuccess: () => {
          triggerHaptic('success');
          setCommentText('');
          void refetchComments();
          void queryClient.invalidateQueries({ queryKey: [`/api/community/posts/${pid}`] });
          void queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
        },
        onError: () => Alert.alert('Hata', 'Yorum gönderilemedi.'),
      },
    );
  };

  const handleDeletePost = () => {
    Alert.alert('Gönderiyi sil', 'Bu gönderiyi silmek istediğinize emin misiniz?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await customFetch(`/api/community/posts/${pid}`, { method: 'DELETE' });
              void queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
              Alert.alert('Silindi', 'Gönderiniz kaldırıldı.');
              router.back();
            } catch {
              Alert.alert('Hata', 'Gönderi silinemedi.');
            }
          })();
        },
      },
    ]);
  };

  const handleOpenEdit = () => {
    setEditContent(post?.content ?? '');
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!editContent.trim()) {
      Alert.alert('Boş içerik', 'Gönderi metni boş bırakılamaz.');
      return;
    }
    setIsEditing(true);
    try {
      await customFetch(`/api/community/posts/${pid}`, {
        method: 'PUT',
        body: JSON.stringify({ content: editContent.trim() }),
      });
      await refetchPost();
      void queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
      setShowEditModal(false);
      triggerHaptic('success');
      Alert.alert('Güncellendi', 'Gönderiniz düzenlendi.');
    } catch {
      Alert.alert('Hata', 'Gönderi güncellenemedi.');
    } finally {
      setIsEditing(false);
    }
  };

  const handleDeleteComment = (commentId: string) => {
    Alert.alert('Yorumu sil', 'Bu yorumu silmek istediğinize emin misiniz?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await customFetch(`/api/community/comments/${commentId}`, { method: 'DELETE' });
              void refetchComments();
              void queryClient.invalidateQueries({ queryKey: [`/api/community/posts/${pid}`] });
              void queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
            } catch {
              Alert.alert('Hata', 'Yorum silinemedi.');
            }
          })();
        },
      },
    ]);
  };

  const handlePostOptionsMenu = () => {
    Alert.alert('Gönderi seçenekleri', 'Bu gönderi veya yazarı hakkında ne yapmak istersiniz?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Gönderiyi şikayet et', onPress: promptReportReason },
      { text: 'Kullanıcıyı engelle', style: 'destructive', onPress: confirmBlockUser },
    ]);
  };

  const promptReportReason = () => {
    Alert.alert('Şikayet nedeni', 'Bir neden seçin:', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Taciz veya zorbalık', onPress: () => sendReport('Taciz veya Zorbalık') },
      { text: 'Yanıltıcı tıbbi bilgi', onPress: () => sendReport('Yanıltıcı Tıbbi Bilgi') },
      { text: 'Uygunsuz içerik', onPress: () => sendReport('Uygunsuz veya Müstehcen') },
      { text: 'Spam veya reklam', onPress: () => sendReport('Spam veya Reklam') },
    ]);
  };

  const sendReport = (reason: string) => {
    reportMutation.mutate(
      { postId: pid, data: { reason } },
      {
        onSuccess: () => {
          Alert.alert('Alındı', 'Bildiriminiz inceleme için moderasyon ekibine iletildi.');
        },
        onError: () => {
          Alert.alert('Hata', 'Şikayet iletilemedi.');
        },
      },
    );
  };

  const confirmBlockUser = () => {
    if (!post?.authorId) return;
    Alert.alert(
      'Kullanıcıyı engelle',
      `${post.authorName || 'Bu kullanıcı'} engellensin mi? Engellediğinizde birbirinizin gönderilerini ve profilini göremezsiniz.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Engelle',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                await customFetch(`/api/community/block/${post.authorId}`, { method: 'POST' });
                void queryClient.invalidateQueries({ queryKey: ['/api/community'] });
                Alert.alert('Engellendi', 'Bu kullanıcının paylaşımları artık akışınızda görünmeyecek.');
                router.back();
              } catch {
                Alert.alert('Hata', 'Kullanıcı engellenemedi.');
              }
            })();
          },
        },
      ],
    );
  };

  if (isLoading) return <LoadingScreen />;

  const comments = commentsData?.items ?? [];

  const renderComment = ({ item }: { item: CommentResponseDto }) => {
    const isCommentAuthor = me?.id === item?.authorId;
    const canDelete = isCommentAuthor || isPostAuthor || isAdmin;

    return (
      <View style={[styles.commentCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.commentAvatar, { backgroundColor: colors.primary + '1A' }]}>
          <Text style={[styles.commentInitial, { color: colors.primary }]}>
            {(item?.authorName ?? '?')[0]?.toLocaleUpperCase('tr-TR')}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.commentAuthor, { color: colors.text }]}>{item?.authorName ?? 'Anonim'}</Text>
          <Text style={[styles.commentContent, { color: colors.textSecondary }]}>{item?.content ?? ''}</Text>
        </View>
        {canDelete ? (
          <Pressable
            onPress={() => item?.id && handleDeleteComment(item.id)}
            style={styles.delCommentBtn}
            hitSlop={8}
          >
            <Ionicons name="trash-outline" size={16} color={colors.danger} />
          </Pressable>
        ) : null}
      </View>
    );
  };

  const isEdited = Boolean((post as any)?.isEdited || (post as any)?.is_edited);

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <LivingThemeBackdrop subtle />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <Pressable
            onPress={() => router.back()}
            style={[styles.iconBtn, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}
            hitSlop={6}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Paylaşım</Text>

          <View style={styles.headerRight}>
            {canModifyPost ? (
              <View style={styles.editDeleteRow}>
                <Pressable
                  onPress={handleOpenEdit}
                  style={[styles.iconBtn, { backgroundColor: colors.primary + '16', borderColor: colors.primary + '32' }]}
                  hitSlop={6}
                >
                  <Ionicons name="create-outline" size={18} color={colors.primary} />
                </Pressable>
                <Pressable
                  onPress={handleDeletePost}
                  style={[styles.iconBtn, { backgroundColor: colors.danger + '12', borderColor: colors.danger + '2E' }]}
                  hitSlop={6}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={handlePostOptionsMenu}
                style={[styles.iconBtn, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}
                hitSlop={6}
              >
                <Ionicons name="ellipsis-horizontal" size={18} color={colors.textMuted} />
              </Pressable>
            )}
          </View>
        </View>

        <FlatList
          data={comments}
          keyExtractor={(item) => item?.id ?? Math.random().toString()}
          renderItem={renderComment}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={[styles.postCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
              <View style={styles.postHeader}>
                <View style={[styles.avatar, { backgroundColor: colors.primary + '1A' }]}>
                  <Text style={[styles.avatarText, { color: colors.primary }]}>
                    {(post?.authorName ?? '?')[0]?.toLocaleUpperCase('tr-TR')}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.authorName, { color: colors.text }]}>{post?.authorName ?? 'Anonim'}</Text>
                  {post?.category ? (
                    <View style={[styles.catBadge, { backgroundColor: colors.accent + '18' }]}>
                      <Text style={[styles.catBadgeText, { color: colors.accent }]}>{post.category}</Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <Text style={[styles.postContent, { color: colors.text }]}>{post?.content ?? ''}</Text>

              {isEdited ? (
                <View style={styles.editedBadge}>
                  <Ionicons name="create-outline" size={12} color={colors.textMuted} />
                  <Text style={[styles.editedText, { color: colors.textMuted }]}>Düzenlendi</Text>
                </View>
              ) : null}

              <View style={[styles.postActions, { borderTopColor: colors.border }]}>
                <Pressable
                  style={[
                    styles.actionBtn,
                    { backgroundColor: post?.isLiked ? colors.primary + '16' : 'transparent' },
                  ]}
                  onPress={handleLike}
                >
                  <Ionicons
                    name={post?.isLiked ? 'heart' : 'heart-outline'}
                    size={20}
                    color={post?.isLiked ? colors.primary : colors.textMuted}
                  />
                  <Text style={[styles.actionText, { color: post?.isLiked ? colors.primary : colors.textMuted }]}>
                    {post?.likesCount ?? 0}
                  </Text>
                </Pressable>
                <Pressable style={styles.actionBtn} onPress={() => commentInputRef.current?.focus()}>
                  <Ionicons name="chatbubble-outline" size={18} color={colors.textMuted} />
                  <Text style={[styles.actionText, { color: colors.textMuted }]}>{post?.commentsCount ?? 0}</Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.actionBtn,
                    { backgroundColor: post?.isSaved ? colors.primary + '16' : 'transparent' },
                  ]}
                  onPress={handleSave}
                >
                  <Ionicons
                    name={post?.isSaved ? 'bookmark' : 'bookmark-outline'}
                    size={18}
                    color={post?.isSaved ? colors.primary : colors.textMuted}
                  />
                </Pressable>
              </View>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.noCommentsBox}>
              <Ionicons name="chatbubbles-outline" size={30} color={colors.textMuted} />
              <Text style={[styles.noComments, { color: colors.textMuted }]}>
                Henüz yorum yok. İlk yanıtı siz yazabilirsiniz.
              </Text>
            </View>
          }
        />

        <View
          style={[
            styles.commentInputBar,
            {
              backgroundColor: colors.cardElevated,
              paddingBottom: Math.max(insets.bottom, 10),
              borderTopColor: colors.border,
            },
          ]}
        >
          <TextInput
            ref={commentInputRef}
            style={[
              styles.input,
              { backgroundColor: colors.background, color: colors.text, borderColor: colors.border },
            ]}
            placeholder="Bir yanıt yazın..."
            placeholderTextColor={colors.textMuted}
            value={commentText}
            onChangeText={setCommentText}
          />
          <Pressable
            style={[
              styles.sendBtn,
              { backgroundColor: commentText.trim() ? colors.primary : colors.border },
            ]}
            onPress={handleComment}
            disabled={commentMutation.isPending || !commentText.trim()}
          >
            <Ionicons name="send" size={16} color={commentText.trim() ? '#FFFFFF' : colors.textMuted} />
          </Pressable>
        </View>

        <SmoothModalSheet
          visible={showEditModal}
          onClose={() => setShowEditModal(false)}
          title="Gönderiyi düzenle"
        >
          <TextInput
            style={[
              styles.editInput,
              { backgroundColor: colors.background, color: colors.text, borderColor: colors.border },
            ]}
            value={editContent}
            onChangeText={setEditContent}
            placeholder="Gönderi metninizi düzenleyin..."
            placeholderTextColor={colors.textMuted}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
          />
          <SpringButton
            title={isEditing ? 'Kaydediliyor...' : 'Değişiklikleri kaydet'}
            icon="checkmark-outline"
            onPress={() => void handleSaveEdit()}
            disabled={isEditing || !editContent.trim()}
            loading={isEditing}
          />
        </SmoothModalSheet>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: Fonts.serifSemiBold,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  editDeleteRow: {
    flexDirection: 'row',
    gap: 6,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  postCard: {
    borderRadius: 22,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginBottom: 12,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontFamily: Fonts.sansBold,
  },
  authorName: {
    fontSize: 15,
    fontFamily: Fonts.sansBold,
  },
  catBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginTop: 3,
  },
  catBadgeText: {
    fontSize: 11,
    fontFamily: Fonts.sansBold,
  },
  postContent: {
    fontSize: 15,
    fontFamily: Fonts.sansRegular,
    lineHeight: 23,
    marginBottom: 12,
  },
  editedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 10,
  },
  editedText: {
    fontSize: 11.5,
    fontFamily: Fonts.sansMedium,
  },
  postActions: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 11,
  },
  actionText: {
    fontSize: 13,
    fontFamily: Fonts.sansSemiBold,
  },
  commentCard: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 16,
    marginBottom: 8,
    gap: 10,
    borderWidth: 1,
  },
  commentAvatar: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentInitial: {
    fontSize: 12.5,
    fontFamily: Fonts.sansBold,
  },
  commentAuthor: {
    fontSize: 13,
    fontFamily: Fonts.sansBold,
    marginBottom: 2,
  },
  commentContent: {
    fontSize: 13.5,
    fontFamily: Fonts.sansRegular,
    lineHeight: 19,
  },
  delCommentBtn: {
    padding: 6,
  },
  noCommentsBox: {
    alignItems: 'center',
    marginTop: 28,
    gap: 8,
  },
  noComments: {
    textAlign: 'center',
    fontSize: 13.5,
    fontFamily: Fonts.sansRegular,
  },
  commentInputBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 10,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    borderRadius: 15,
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: Fonts.sansRegular,
    borderWidth: 1,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editInput: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    fontSize: 15,
    fontFamily: Fonts.sansRegular,
    minHeight: 126,
    marginBottom: 16,
  },
});
