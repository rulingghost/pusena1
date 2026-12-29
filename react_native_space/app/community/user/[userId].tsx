import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { LoadingScreen } from '@/src/components/LoadingScreen';
import { LivingThemeBackdrop } from '@/src/components/LivingThemeBackdrop';
import { SmoothModalSheet, SpringButton, triggerHaptic } from '@/src/components/MotionKit';
import {
  useFollowList,
  useToggleFollow,
  useUserPosts,
  useUserProfile,
  type PostSummary,
} from '@/src/api/bloomClient';
import { getErrorMessage } from '@/src/api/customFetch';

type FollowKind = 'followers' | 'following';

function formatDate(dateStr?: string) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return 'Az önce';
  if (diffMin < 60) return `${diffMin} dk`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH} sa`;
  return `${Math.floor(diffH / 24)} gün`;
}

function initial(name?: string | null) {
  return (name ?? '?')[0]?.toLocaleUpperCase('tr-TR') ?? '?';
}

export default function UserProfileScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const router = useRouter();
  const { userId = '' } = useLocalSearchParams();
  const uid = String(userId);

  const { data: profile, isLoading } = useUserProfile(uid);
  const { data: postsData, isLoading: postsLoading } = useUserPosts(
    profile?.canSeePosts ? uid : undefined,
  );
  const toggleFollow = useToggleFollow();

  const [followKind, setFollowKind] = useState<FollowKind | null>(null);
  const { data: followData, isLoading: followLoading } = useFollowList(
    followKind ? uid : undefined,
    followKind ?? 'followers',
  );

  const [optimisticFollow, setOptimisticFollow] = useState<boolean | null>(null);
  const isFollowing = optimisticFollow ?? profile?.isFollowing ?? false;

  useEffect(() => {
    setOptimisticFollow(null);
  }, [profile?.isFollowing]);

  const followersCount =
    (profile?.followersCount ?? 0) +
    (optimisticFollow == null || optimisticFollow === profile?.isFollowing
      ? 0
      : optimisticFollow
        ? 1
        : -1);

  const handleToggleFollow = () => {
    if (!uid) return;
    if (!isFollowing && profile?.canFollow === false) return;
    triggerHaptic('light');
    setOptimisticFollow(!isFollowing);
    toggleFollow.mutate(uid, {
      onError: (err: unknown) => {
        setOptimisticFollow(null);
        Alert.alert('Takip', getErrorMessage(err, 'Takip işlemi yapılamadı'));
      },
    });
  };

  const openProfile = (nextId: string) => {
    setFollowKind(null);
    if (nextId === uid) return;
    router.push(`/community/user/${nextId}`);
  };

  if (isLoading) return <LoadingScreen />;

  const posts = profile?.canSeePosts ? postsData?.items ?? [] : [];

  const renderPost = ({ item }: { item: PostSummary }) => (
    <Pressable
      style={[styles.postCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}
      onPress={() => router.push(`/community/${item.id}`)}
    >
      <View style={styles.postTopRow}>
        {item.category ? (
          <View style={[styles.catBadge, { backgroundColor: colors.accent + '18' }]}>
            <Text style={[styles.catBadgeText, { color: colors.accent }]}>{item.category}</Text>
          </View>
        ) : (
          <View />
        )}
        <Text style={[styles.postTime, { color: colors.textMuted }]}>{formatDate(item.createdAt)}</Text>
      </View>
      <Text style={[styles.postContent, { color: colors.text }]}>{item.content}</Text>
      {item.isEdited ? (
        <View style={styles.editedRow}>
          <Ionicons name="create-outline" size={12} color={colors.textMuted} />
          <Text style={[styles.editedHint, { color: colors.textMuted }]}>Düzenlendi</Text>
        </View>
      ) : null}
      <View style={[styles.postActions, { borderTopColor: colors.border }]}>
        <View style={styles.actionBtn}>
          <Ionicons
            name={item.isLiked ? 'heart' : 'heart-outline'}
            size={16}
            color={item.isLiked ? colors.primary : colors.textMuted}
          />
          <Text style={[styles.actionText, { color: item.isLiked ? colors.primary : colors.textMuted }]}>
            {item.likesCount ?? 0}
          </Text>
        </View>
        <View style={styles.actionBtn}>
          <Ionicons name="chatbubble-outline" size={15} color={colors.textMuted} />
          <Text style={[styles.actionText, { color: colors.textMuted }]}>{item.commentsCount ?? 0}</Text>
        </View>
      </View>
    </Pressable>
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <LivingThemeBackdrop subtle />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.iconBtn, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}
          hitSlop={6}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
          Profil
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        renderItem={renderPost}
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.profileHeader}>
            <View style={[styles.bigAvatar, { backgroundColor: colors.primary + '1A' }]}>
              <Text style={[styles.bigAvatarText, { color: colors.primary }]}>{initial(profile?.name)}</Text>
            </View>
            <Text style={[styles.name, { color: colors.text }]}>{profile?.name ?? 'Anonim'}</Text>
            {profile?.biography ? (
              <Text style={[styles.bio, { color: colors.textSecondary }]}>{profile.biography}</Text>
            ) : null}

            <View style={[styles.statsRow, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.text }]}>{profile?.postsCount ?? 0}</Text>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>gönderi</Text>
              </View>
              <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
              <Pressable style={styles.statItem} onPress={() => setFollowKind('followers')}>
                <Text style={[styles.statValue, { color: colors.text }]}>{followersCount}</Text>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>takipçi</Text>
              </Pressable>
              <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
              <Pressable style={styles.statItem} onPress={() => setFollowKind('following')}>
                <Text style={[styles.statValue, { color: colors.text }]}>{profile?.followingCount ?? 0}</Text>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>takip</Text>
              </Pressable>
            </View>

            {!profile?.isSelf && profile?.canFollow !== false ? (
              <SpringButton
                title={isFollowing ? 'Takip ediliyor' : 'Takip et'}
                icon={isFollowing ? 'checkmark-outline' : 'person-add-outline'}
                variant={isFollowing ? 'secondary' : 'primary'}
                onPress={handleToggleFollow}
                style={styles.followBtn}
              />
            ) : null}
            {!profile?.isSelf && profile?.canFollow === false ? (
              <Text style={[styles.followClosedText, { color: colors.textMuted }]}>
                Bu kullanıcı takip edilmeyi kapattı
              </Text>
            ) : null}

            <Text style={[styles.sectionTitle, { color: colors.text }]}>Gönderiler</Text>
          </View>
        }
        ListEmptyComponent={
          profile?.canSeePosts === false ? (
            <View style={styles.emptyState}>
              <Ionicons name="lock-closed-outline" size={38} color={colors.textMuted} />
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                Bu kullanıcı gönderilerini gizlemiş
              </Text>
            </View>
          ) : postsLoading ? (
            <ActivityIndicator style={{ marginTop: 30 }} color={colors.primary} />
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="chatbubbles-outline" size={38} color={colors.textMuted} />
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>Henüz paylaşım yok</Text>
            </View>
          )
        }
      />

      <SmoothModalSheet
        visible={followKind !== null}
        onClose={() => setFollowKind(null)}
        title={followKind === 'following' ? 'Takip edilenler' : 'Takipçiler'}
      >
        <FlatList
          data={followData?.items ?? []}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          renderItem={({ item }) => (
            <Pressable style={styles.followRow} onPress={() => openProfile(item.id)}>
              <View style={[styles.rowAvatar, { backgroundColor: colors.primary + '1A' }]}>
                <Text style={[styles.rowInitial, { color: colors.primary }]}>{initial(item.name)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowName, { color: colors.text }]} numberOfLines={1}>
                  {item.name}
                </Text>
                {item.biography ? (
                  <Text style={[styles.rowBio, { color: colors.textMuted }]} numberOfLines={1}>
                    {item.biography}
                  </Text>
                ) : null}
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          )}
          ListEmptyComponent={
            followLoading ? (
              <ActivityIndicator style={{ marginTop: 24 }} color={colors.primary} />
            ) : (
              <Text style={[styles.modalEmpty, { color: colors.textMuted }]}>
                {followKind === 'following' ? 'Henüz kimseyi takip etmiyor' : 'Henüz takipçisi yok'}
              </Text>
            )
          }
        />
      </SmoothModalSheet>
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
  headerSpacer: {
    width: 38,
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
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: 8,
  },
  bigAvatar: {
    width: 86,
    height: 86,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  bigAvatarText: {
    fontSize: 32,
    fontFamily: Fonts.serifBold,
  },
  name: {
    fontSize: 21,
    fontFamily: Fonts.serifSemiBold,
  },
  bio: {
    fontSize: 13.5,
    fontFamily: Fonts.sansRegular,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 12,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 20,
    borderWidth: 1,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: 1,
    height: 26,
  },
  statValue: {
    fontSize: 18,
    fontFamily: Fonts.serifBold,
  },
  statLabel: {
    fontSize: 11.5,
    fontFamily: Fonts.sansMedium,
  },
  followBtn: {
    alignSelf: 'stretch',
    marginTop: 14,
  },
  followClosedText: {
    fontSize: 13,
    fontFamily: Fonts.sansMedium,
    marginTop: 14,
  },
  sectionTitle: {
    alignSelf: 'flex-start',
    fontSize: 17,
    fontFamily: Fonts.serifSemiBold,
    marginTop: 22,
    marginBottom: 12,
  },
  postCard: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  postTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  catBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  catBadgeText: {
    fontSize: 11,
    fontFamily: Fonts.sansBold,
  },
  postTime: {
    fontSize: 11.5,
    fontFamily: Fonts.sansRegular,
  },
  postContent: {
    fontSize: 14,
    fontFamily: Fonts.sansRegular,
    lineHeight: 21,
    marginBottom: 10,
  },
  editedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  editedHint: {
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
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  actionText: {
    fontSize: 12.5,
    fontFamily: Fonts.sansSemiBold,
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 28,
    gap: 10,
  },
  emptyText: {
    fontSize: 13.5,
    fontFamily: Fonts.sansRegular,
    textAlign: 'center',
  },
  followRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
  },
  rowAvatar: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowInitial: {
    fontSize: 14.5,
    fontFamily: Fonts.sansBold,
  },
  rowName: {
    fontSize: 14.5,
    fontFamily: Fonts.sansBold,
  },
  rowBio: {
    fontSize: 12,
    fontFamily: Fonts.sansRegular,
    marginTop: 2,
  },
  modalEmpty: {
    fontSize: 13.5,
    fontFamily: Fonts.sansRegular,
    textAlign: 'center',
    paddingVertical: 24,
  },
});
