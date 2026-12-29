import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, RefreshControl, Alert, TextInput, ActivityIndicator, ScrollView, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Colors } from '@/src/theme/colors';
import { Fonts } from '@/src/theme/typography';
import { useCommunityControllerLikePost, useCommunityControllerSavePost } from '@/src/api/generated/api';
import type { CommunityPostResponseDto } from '@/src/api/generated/schemas';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { useSearchUsers, useToggleFollow, useMyPosts } from '@/src/api/bloomClient';
import type { CommunityUser, MyPostWithComments } from '@/src/api/bloomClient';
import { customFetch } from '@/src/api/customFetch';
import { resolveMediaUrl } from '@/src/utils/mediaUrl';
import { LivingThemeBackdrop } from '@/src/components/LivingThemeBackdrop';
import { RevealView, SpringCard, triggerHaptic } from '@/src/components/MotionKit';

const CATEGORIES = [
  { key: undefined, label: 'Tümü' },
  { key: 'genel', label: 'Genel' },
  { key: 'gebelik', label: 'Gebelik' },
  { key: 'regl', label: 'Regl' },
  { key: 'ilişki', label: 'İlişki' },
  { key: 'sağlık', label: 'Sağlık' },
];

type TabKey = 'feed' | 'people' | 'mine';

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'feed', label: 'Gönderiler' },
  { key: 'people', label: 'Kişiler' },
  { key: 'mine', label: 'Paylaşımların' },
];

function formatDate(dateStr?: string) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Az önce';
  if (diffMin < 60) return `${diffMin} dk`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH} sa`;
  const diffD = Math.floor(diffH / 24);
  return `${diffD} gün`;
}

function initial(name?: string | null) {
  return (name ?? '?')?.[0]?.toLocaleUpperCase('tr-TR') ?? '?';
}

function UserAvatar({
  uri,
  name,
  size,
  radius,
}: {
  uri?: string | null;
  name?: string | null;
  size: number;
  radius: number;
}) {
  const { colors } = useTheme();
  const resolved = resolveMediaUrl(uri);
  return (
    <View style={{ width: size, height: size, borderRadius: radius, backgroundColor: colors.accentLight, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      {resolved ? (
        <Image source={{ uri: resolved }} style={{ width: size, height: size }} />
      ) : (
        <Text style={{ color: colors.primary, fontFamily: Fonts.sansBold, fontSize: size * 0.34 }}>{initial(name)}</Text>
      )}
    </View>
  );
}

function FollowButton({ user }: { user: CommunityUser }) {
  const { colors } = useTheme();
  const toggleFollow = useToggleFollow();
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const following = optimistic ?? user.isFollowing;

  useEffect(() => {
    setOptimistic(null);
  }, [user.isFollowing]);

  const onPress = () => {
    triggerHaptic('selection');
    setOptimistic(!following);
    toggleFollow.mutate(user.id, { onError: () => setOptimistic(null) });
  };

  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      style={[
        styles.followBtn,
        following
          ? { backgroundColor: 'transparent', borderColor: colors.border, borderWidth: 1 }
          : { backgroundColor: colors.primary },
      ]}
    >
      <Text style={[styles.followBtnText, { color: following ? colors.textSecondary : '#fff' }]}>
        {following ? 'Takiptesin' : 'Takip et'}
      </Text>
    </Pressable>
  );
}

function PersonRow({ user, onPress }: { user: CommunityUser; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable style={[styles.personRow, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={onPress}>
      <UserAvatar uri={user.avatarUrl} name={user.name} size={44} radius={16} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.personName, { color: colors.text }]} numberOfLines={1}>{user.name}</Text>
        {!!user.biography && (
          <Text style={[styles.personBio, { color: colors.textSecondary }]} numberOfLines={1}>{user.biography}</Text>
        )}
        <Text style={[styles.personMeta, { color: colors.textMuted }]}>
          {user.postsCount ?? 0} gönderi · {user.followersCount ?? 0} takipçi
          {user.matchReason ? ` · ${user.matchReason}` : ''}
        </Text>
      </View>
      <FollowButton user={user} />
    </Pressable>
  );
}

function MyPostCard({ post, onPress }: { post: MyPostWithComments; onPress: () => void }) {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const comments = post.comments ?? [];
  const visibleComments = expanded ? comments : comments.slice(0, 2);

  return (
    <View style={[styles.postCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Pressable onPress={onPress}>
        <View style={styles.myPostTopRow}>
          {!!post.category && (
            <View style={[styles.catBadge, { backgroundColor: colors.accentLight }]}>
              <Text style={[styles.catBadgeText, { color: colors.primary }]}>{post.category}</Text>
            </View>
          )}
          <Text style={[styles.postTime, { color: colors.textMuted }]}>{formatDate(post.createdAt)}</Text>
        </View>
        <Text style={[styles.postContent, { color: colors.text }]}>{post.content}</Text>
        {post.isEdited && (
          <View style={styles.editedRow}>
            <Ionicons name="create-outline" size={12} color={colors.textMuted} />
            <Text style={[styles.editedHint, { color: colors.textMuted }]}>Düzenlendi</Text>
          </View>
        )}
        <View style={[styles.postActions, { borderTopColor: colors.border }]}>
          <View style={styles.actionBtn}>
            <Ionicons name="heart-outline" size={16} color={colors.textMuted} />
            <Text style={[styles.actionText, { color: colors.textMuted }]}>{post.likesCount ?? 0}</Text>
          </View>
          <View style={styles.actionBtn}>
            <Ionicons name="chatbubble-outline" size={15} color={colors.textMuted} />
            <Text style={[styles.actionText, { color: colors.textMuted }]}>{post.commentsCount ?? 0}</Text>
          </View>
        </View>
      </Pressable>

      {comments.length > 0 && (
        <View style={[styles.commentThread, { borderLeftColor: colors.border }]}>
          {visibleComments.map((c) => (
            <View key={c.id} style={styles.commentRow}>
              <UserAvatar uri={c.authorAvatarUrl} name={c.authorName} size={28} radius={10} />
              <View style={{ flex: 1 }}>
                <View style={styles.commentHeaderRow}>
                  <Text style={[styles.commentAuthor, { color: colors.text }]} numberOfLines={1}>{c.authorName}</Text>
                  <Text style={[styles.commentTime, { color: colors.textMuted }]}>{formatDate(c.createdAt)}</Text>
                </View>
                <Text style={[styles.commentContent, { color: colors.textSecondary }]}>{c.content}</Text>
              </View>
            </View>
          ))}
          {comments.length > 2 && (
            <Pressable onPress={() => setExpanded((v) => !v)} hitSlop={6}>
              <Text style={[styles.expandText, { color: colors.primary }]}>
                {expanded ? 'Yorumları gizle' : `${comments.length} yorumun tümünü gör`}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

export default function CommunityScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<TabKey>('feed');
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setSearchQuery(searchInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['/api/community/posts', category, searchQuery, tab],
    queryFn: () =>
      customFetch<{ items: CommunityPostResponseDto[] }>(
        `/api/community/posts?page=1&limit=20${category ? `&category=${encodeURIComponent(category)}` : ''}${
          tab === 'feed' && searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ''
        }`,
      ),
    enabled: tab === 'feed',
  });
  const [refreshing, setRefreshing] = useState(false);
  const likeMutation = useCommunityControllerLikePost();
  const saveMutation = useCommunityControllerSavePost();

  const { data: usersData, isLoading: usersLoading } = useSearchUsers(searchQuery, tab === 'people');
  const { data: myPostsData, isLoading: myPostsLoading, refetch: refetchMyPosts } = useMyPosts();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const onRefreshMine = useCallback(async () => {
    setRefreshing(true);
    await refetchMyPosts();
    setRefreshing(false);
  }, [refetchMyPosts]);

  const handleLike = (postId: string) => {
    triggerHaptic('light');
    const queryKey = ['/api/community/posts', category, searchQuery, tab];
    const previous = queryClient.getQueryData<{ items: CommunityPostResponseDto[] }>(queryKey);
    queryClient.setQueryData<{ items: CommunityPostResponseDto[] }>(queryKey, (old) => {
      if (!old?.items) return old;
      return {
        ...old,
        items: old.items.map((p) => {
          if (p.id !== postId) return p;
          const nextLiked = !p.isLiked;
          return {
            ...p,
            isLiked: nextLiked,
            likesCount: Math.max(0, (p.likesCount ?? 0) + (nextLiked ? 1 : -1)),
          };
        }),
      };
    });
    likeMutation.mutate(
      { postId },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
        },
        onError: () => {
          if (previous) queryClient.setQueryData(queryKey, previous);
          Alert.alert('Hata', 'Beğeni kaydedilemedi.');
        },
      },
    );
  };

  const handleSave = (postId: string) => {
    triggerHaptic('selection');
    const queryKey = ['/api/community/posts', category, searchQuery, tab];
    const previous = queryClient.getQueryData<{ items: CommunityPostResponseDto[] }>(queryKey);
    queryClient.setQueryData<{ items: CommunityPostResponseDto[] }>(queryKey, (old) => {
      if (!old?.items) return old;
      return {
        ...old,
        items: old.items.map((p) => (p.id === postId ? { ...p, isSaved: !p.isSaved } : p)),
      };
    });
    saveMutation.mutate(
      { postId },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
          void queryClient.invalidateQueries({ queryKey: ['/api/community/saved'] });
        },
        onError: () => {
          if (previous) queryClient.setQueryData(queryKey, previous);
          Alert.alert('Hata', 'Kaydetme işlemi başarısız.');
        },
      },
    );
  };

  const openProfile = (userId?: string) => {
    if (!userId) return;
    triggerHaptic('light');
    router.push(`/community/user/${userId}`);
  };

  const renderPost = ({ item }: { item: CommunityPostResponseDto }) => (
    <SpringCard
      style={[styles.postCard, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={() => router.push(`/community/${item?.id}`)}
    >
      <View style={styles.postHeader}>
        <Pressable style={styles.authorTap} onPress={() => openProfile(item?.authorId)} hitSlop={4}>
          <UserAvatar uri={item?.authorAvatarUrl} name={item?.authorName} size={38} radius={14} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.authorName, { color: colors.text }]}>{item?.authorName ?? 'Anonim'}</Text>
            <Text style={[styles.postTime, { color: colors.textMuted }]}>{formatDate(item?.createdAt)}</Text>
          </View>
        </Pressable>
        {item?.category && (
          <View style={[styles.catBadge, { backgroundColor: colors.accentLight }]}>
            <Text style={[styles.catBadgeText, { color: colors.primary }]}>{item.category}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.postContent, { color: colors.text }]}>{item?.content ?? ''}</Text>
      {((item as any)?.isEdited || (item as any)?.is_edited) && (
        <View style={styles.editedRow}>
          <Ionicons name="create-outline" size={12} color={colors.textMuted} />
          <Text style={[styles.editedHint, { color: colors.textMuted }]}>Düzenlendi</Text>
        </View>
      )}
      <View style={[styles.postActions, { borderTopColor: colors.border }]}>
        <Pressable style={[styles.actionBtn, { backgroundColor: item?.isLiked ? colors.primary + '16' : 'transparent' }]} onPress={() => handleLike(item?.id)}>
          <Ionicons name={item?.isLiked ? 'heart' : 'heart-outline'} size={18} color={item?.isLiked ? colors.primary : colors.textMuted} />
          <Text style={[styles.actionText, { color: item?.isLiked ? colors.primary : colors.textMuted }]}>{item?.likesCount ?? 0}</Text>
        </Pressable>
        <Pressable style={styles.actionBtn} onPress={() => { triggerHaptic('light'); router.push(`/community/${item?.id}?focusComment=1`); }}>
          <Ionicons name="chatbubble-outline" size={16} color={colors.textMuted} />
          <Text style={[styles.actionText, { color: colors.textMuted }]}>{item?.commentsCount ?? 0}</Text>
        </Pressable>
        <Pressable style={[styles.actionBtn, { backgroundColor: item?.isSaved ? colors.primary + '16' : 'transparent' }]} onPress={() => handleSave(item?.id)}>
          <Ionicons name={item?.isSaved ? 'bookmark' : 'bookmark-outline'} size={16} color={item?.isSaved ? colors.primary : colors.textMuted} />
        </Pressable>
      </View>
    </SpringCard>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LivingThemeBackdrop subtle />
      <RevealView delay={20} style={[styles.headerRow, { paddingTop: insets.top + 12 }]}>
        <Text style={[styles.title, { color: colors.text }]}>Topluluk</Text>
        <Pressable
          style={[styles.createBtn, { backgroundColor: colors.primary, borderBottomWidth: 3, borderBottomColor: colors.primaryDark }]}
          onPress={() => {
            triggerHaptic('medium');
            router.push('/community/create');
          }}
        >
          <Ionicons name="add" size={22} color="#fff" />
        </Pressable>
      </RevealView>

      <RevealView delay={50} style={[styles.segmented, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
        {TABS.map((t) => (
          <Pressable
            key={t.key}
            style={[styles.segment, tab === t.key && { backgroundColor: colors.primary }]}
            onPress={() => {
              triggerHaptic('selection');
              setTab(t.key);
            }}
          >
            <Text
              style={[
                styles.segmentText,
                {
                  color: tab === t.key ? '#fff' : colors.textSecondary,
                  fontFamily: tab === t.key ? Fonts.sansBold : Fonts.sansMedium,
                },
              ]}
              numberOfLines={1}
            >
              {t.label}
            </Text>
          </Pressable>
        ))}
      </RevealView>

      {tab === 'feed' && (
        <View style={{ flex: 1 }}>
          <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="search-outline" size={18} color={colors.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Gönderilerde ara"
              placeholderTextColor={colors.textMuted}
              value={searchInput}
              onChangeText={setSearchInput}
              autoCorrect={false}
              returnKeyType="search"
            />
            {searchInput.length > 0 && (
              <Pressable onPress={() => setSearchInput('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </Pressable>
            )}
          </View>
          <ScrollView
            horizontal
            style={styles.chipList}
            contentContainerStyle={styles.chipContent}
            showsHorizontalScrollIndicator={false}
          >
            {CATEGORIES.map((item) => {
              const active = category === item.key;
              return (
                <Pressable
                  key={item.key ?? 'all'}
                  style={[
                    styles.chip,
                    active
                      ? { backgroundColor: colors.primary, borderColor: colors.primaryDark, borderBottomWidth: 2 }
                      : { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                  onPress={() => {
                    triggerHaptic('selection');
                    setCategory(item.key);
                  }}
                >
                  <Text style={[styles.chipText, { color: active ? '#fff' : colors.text }]} numberOfLines={1}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <FlatList
            style={{ flex: 1 }}
            data={data?.items ?? []}
            keyExtractor={(item) => item?.id ?? Math.random().toString()}
            renderItem={renderPost}
            contentContainerStyle={styles.listContent}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
            ListEmptyComponent={
              isLoading ? (
                <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
              ) : (
                <View style={styles.emptyState}>
                  <Ionicons name="chatbubbles-outline" size={44} color={colors.textMuted} />
                  <Text style={[styles.emptyText, { color: colors.textMuted }]}>Henüz paylaşım yok</Text>
                </View>
              )
            }
          />
        </View>
      )}

      {tab === 'people' && (
        <View style={{ flex: 1 }}>
          <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="search-outline" size={18} color={colors.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="İsim veya benzer isim ara"
              placeholderTextColor={colors.textMuted}
              value={searchInput}
              onChangeText={setSearchInput}
              autoCorrect={false}
              returnKeyType="search"
            />
            {searchInput.length > 0 && (
              <Pressable onPress={() => setSearchInput('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </Pressable>
            )}
          </View>
          <FlatList
            data={usersData?.items ?? []}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <PersonRow user={item} onPress={() => openProfile(item.id)} />}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={
              usersLoading ? null : (
                <Text style={[styles.peopleHint, { color: colors.textMuted }]}>
                  {searchQuery ? 'Benzer isimler ve profiller' : 'Sana yakın kişiler'}
                </Text>
              )
            }
            ListEmptyComponent={
              usersLoading ? (
                <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
              ) : (
                <View style={styles.emptyState}>
                  <Ionicons name="people-outline" size={44} color={colors.textMuted} />
                  <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                    {searchQuery ? 'Eşleşen kişi yok' : 'Henüz önerilecek kişi yok'}
                  </Text>
                </View>
              )
            }
          />
        </View>
      )}

      {tab === 'mine' && (
        <FlatList
          style={{ flex: 1 }}
          data={myPostsData?.items ?? []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <MyPostCard post={item} onPress={() => router.push(`/community/${item.id}`)} />}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefreshMine} tintColor={colors.primary} />}
          ListEmptyComponent={
            myPostsLoading ? (
              <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="create-outline" size={44} color={colors.textMuted} />
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>Henüz bir paylaşımın yok</Text>
              </View>
            )
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 12 },
  title: { fontFamily: Fonts.serifSemiBold, fontSize: 28, letterSpacing: -0.3 },
  createBtn: {
    width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.primary, shadowOpacity: 0.16, shadowRadius: 8, elevation: 3,
  },

  segmented: {
    flexDirection: 'row', marginHorizontal: 18, marginBottom: 12,
    padding: 4, borderRadius: 18, gap: 4,
  },
  segment: { flex: 1, paddingVertical: 9, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontFamily: Fonts.sansBold, fontSize: 12.5 },

  chipList: { flexGrow: 0, height: 48, marginBottom: 8 },
  chipContent: { paddingHorizontal: 18, alignItems: 'center', gap: 8, paddingRight: 28 },
  chip: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: { fontFamily: Fonts.sansSemiBold, fontSize: 13 },
  listContent: { paddingHorizontal: 18, paddingBottom: 116 },
  postCard: {
    borderRadius: 20, padding: 16, marginBottom: 12, borderWidth: 1,
    shadowColor: '#000', shadowOpacity: 0.025, shadowRadius: 8, elevation: 1,
  },
  postHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  authorTap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 38, height: 38, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  authorName: { fontFamily: Fonts.sansBold, fontSize: 14 },
  postTime: { fontFamily: Fonts.sansRegular, fontSize: 11 },
  catBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  catBadgeText: { fontFamily: Fonts.sansSemiBold, fontSize: 11 },
  postContent: { fontFamily: Fonts.sansRegular, fontSize: 14, lineHeight: 21, marginBottom: 12 },
  editedRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 },
  editedHint: { fontFamily: Fonts.sansMedium, fontSize: 11 },
  postActions: {
    flexDirection: 'row', gap: 12, paddingTop: 10, borderTopWidth: 1,
  },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12,
  },
  actionText: { fontFamily: Fonts.sansSemiBold, fontSize: 12 },
  emptyState: { alignItems: 'center', marginTop: 60, gap: 12 },
  emptyText: { fontFamily: Fonts.sansMedium, fontSize: 14.5 },

  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 18, marginBottom: 12,
    paddingHorizontal: 14, height: 46, borderRadius: 16, borderWidth: 1,
  },
  searchInput: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 14, paddingVertical: 0 },
  peopleHint: { fontFamily: Fonts.sansSemiBold, fontSize: 12, marginBottom: 10 },

  personRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14,
    borderRadius: 18, marginBottom: 10, borderWidth: 1,
  },
  personAvatar: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  personName: { fontFamily: Fonts.sansBold, fontSize: 14.5 },
  personBio: { fontFamily: Fonts.sansRegular, fontSize: 12.5, marginTop: 2 },
  personMeta: { fontFamily: Fonts.sansMedium, fontSize: 11.5, marginTop: 3 },
  followBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14 },
  followBtnText: { fontFamily: Fonts.sansBold, fontSize: 12.5 },

  myPostTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  commentThread: { marginTop: 12, marginLeft: 8, paddingLeft: 12, borderLeftWidth: 2, gap: 10 },
  commentRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  commentAvatar: { width: 28, height: 28, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  commentHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  commentAuthor: { fontFamily: Fonts.sansBold, fontSize: 12.5, flexShrink: 1 },
  commentTime: { fontFamily: Fonts.sansRegular, fontSize: 10.5 },
  commentContent: { fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 18, marginTop: 1 },
  expandText: { fontFamily: Fonts.sansBold, fontSize: 12.5, marginTop: 2 },
});
