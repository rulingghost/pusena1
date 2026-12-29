import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { apiClient } from '@/src/api/client';
import { useSavedArticles, useSavedPosts, useToggleSavedArticle } from '@/src/api/bloomClient';
import { EditorialEmptyState, EditorialPillTabs, EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';

type Tab = 'posts' | 'articles';

interface ArticleLite {
  id: string;
  title: string;
  subtitle?: string;
  categoryName?: string;
  author?: string;
  readTime?: string;
  summary?: string;
}

function relativeTime(dateStr?: string) {
  if (!dateStr) return '';
  const diffMin = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
  if (diffMin < 1) return 'Az önce';
  if (diffMin < 60) return `${diffMin} dk önce`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH} saat önce`;
  return `${Math.floor(diffH / 24)} gün önce`;
}

export default function SavedScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const [tab, setTab] = useState<Tab>('posts');
  const [allArticles, setAllArticles] = useState<ArticleLite[]>([]);
  const [articlesLoading, setArticlesLoading] = useState(true);

  const {
    data: postsData,
    isLoading: postsLoading,
    refetch: refetchPosts,
    isRefetching,
  } = useSavedPosts();
  const {
    data: savedArticlesData,
    isLoading: savedArtLoading,
    refetch: refetchSavedArticles,
  } = useSavedArticles();
  const toggleSavedArticle = useToggleSavedArticle();

  useEffect(() => {
    let cancelled = false;
    apiClient
      .get<any>('/api/articles?category=all&search=')
      .then((res) => {
        if (cancelled) return;
        setAllArticles(res?.items ?? res?.data?.items ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setArticlesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const savedPosts = postsData?.items ?? [];
  const savedArticleIds = new Set((savedArticlesData?.items ?? []).map((s) => s.articleId));
  const savedArticles = allArticles.filter((a) => savedArticleIds.has(a.id));
  const orphanArticleIds = [...savedArticleIds].filter((id) => !allArticles.some((a) => a.id === id));

  const tabs: { key: Tab; label: string }[] = [
    { key: 'posts', label: `Gönderiler${savedPosts.length ? ` (${savedPosts.length})` : ''}` },
    { key: 'articles', label: `Makaleler${savedArticleIds.size ? ` (${savedArticleIds.size})` : ''}` },
  ];

  const renderPosts = () => {
    if (postsLoading) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />;
    if (savedPosts.length === 0) {
      return (
        <EditorialEmptyState
          icon="bookmark-outline"
          title="Kaydedilen gönderi yok"
          message="Toplulukta beğendiğiniz gönderilerin yer imi simgesine dokunarak buraya kaydedebilirsiniz."
          actionLabel="Topluluğa git"
          onAction={() => router.push('/tabs/community')}
        />
      );
    }
    return savedPosts.map((post) => (
      <Pressable
        key={post.id}
        style={[styles.card, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}
        onPress={() => router.push(`/community/${post.id}`)}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.avatar, { backgroundColor: colors.primary + '1A' }]}>
            <Text style={[styles.avatarText, { color: colors.primary }]}>
              {(post.authorName ?? '?')[0]?.toLocaleUpperCase('tr-TR')}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.authorName, { color: colors.text }]}>{post.authorName}</Text>
            <Text style={[styles.timeText, { color: colors.textMuted }]}>{relativeTime(post.createdAt)}</Text>
          </View>
          <View style={[styles.catPill, { backgroundColor: colors.accent + '18' }]}>
            <Text style={[styles.catPillText, { color: colors.accent }]}>{post.category}</Text>
          </View>
        </View>
        <Text style={[styles.cardBody, { color: colors.textSecondary }]} numberOfLines={4}>
          {post.content}
        </Text>
        <View style={[styles.cardFooter, { borderTopColor: colors.border }]}>
          <View style={styles.metaItem}>
            <Ionicons name="heart-outline" size={14} color={colors.textMuted} />
            <Text style={[styles.metaText, { color: colors.textMuted }]}>{post.likesCount}</Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="chatbubble-outline" size={13} color={colors.textMuted} />
            <Text style={[styles.metaText, { color: colors.textMuted }]}>{post.commentsCount}</Text>
          </View>
          <View style={{ flex: 1 }} />
          <Ionicons name="bookmark" size={16} color={colors.primary} />
        </View>
      </Pressable>
    ));
  };

  const renderArticles = () => {
    if (savedArtLoading || articlesLoading) {
      return <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />;
    }
    if (savedArticles.length === 0 && orphanArticleIds.length === 0) {
      return (
        <EditorialEmptyState
          icon="document-text-outline"
          title="Kaydedilen makale yok"
          message="Rehber sekmesindeki makalelerin yer imi simgesine dokunarak buraya ekleyebilirsiniz."
          actionLabel="Rehbere git"
          onAction={() => router.push('/tabs/articles')}
        />
      );
    }
    return (
      <>
        {savedArticles.map((article) => (
          <Pressable
            key={article.id}
            style={[styles.card, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}
            onPress={() => router.push('/tabs/articles')}
          >
            <View style={styles.cardHeader}>
              <View style={[styles.articleIcon, { backgroundColor: colors.floTeal + '1A' }]}>
                <Ionicons name="document-text-outline" size={18} color={colors.floTeal} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.articleTitle, { color: colors.text }]} numberOfLines={2}>
                  {article.title}
                </Text>
                {article.categoryName ? (
                  <Text style={[styles.timeText, { color: colors.textMuted }]}>
                    {article.categoryName}
                    {article.readTime ? ` · ${article.readTime}` : ''}
                  </Text>
                ) : null}
              </View>
              <Pressable
                hitSlop={10}
                onPress={() => {
                  triggerHaptic('light');
                  toggleSavedArticle.mutate({ articleId: article.id });
                }}
              >
                <Ionicons name="bookmark" size={18} color={colors.primary} />
              </Pressable>
            </View>
            {article.summary || article.subtitle ? (
              <Text style={[styles.cardBody, { color: colors.textSecondary }]} numberOfLines={3}>
                {article.summary || article.subtitle}
              </Text>
            ) : null}
          </Pressable>
        ))}
        {orphanArticleIds.map((id) => (
          <View
            key={id}
            style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <View style={styles.cardHeader}>
              <View style={[styles.articleIcon, { backgroundColor: colors.border }]}>
                <Ionicons name="alert-circle-outline" size={17} color={colors.textMuted} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.articleTitle, { color: colors.text }]}>Bu içerik artık mevcut değil</Text>
                <Text style={[styles.timeText, { color: colors.textMuted }]}>Kayıt: {id}</Text>
              </View>
              <Pressable hitSlop={10} onPress={() => toggleSavedArticle.mutate({ articleId: id })}>
                <Ionicons name="close-circle-outline" size={19} color={colors.textMuted} />
              </Pressable>
            </View>
          </View>
        ))}
      </>
    );
  };

  return (
    <EditorialScreen
      kicker="Arşiv"
      title="Kaydedilenler"
      subtitle="Sakladığınız gönderi ve makaleler tek yerde"
      refreshing={isRefetching}
      onRefresh={() => {
        void refetchPosts();
        void refetchSavedArticles();
      }}
    >
      <RevealView delay={25} style={styles.tabsWrap}>
        <EditorialPillTabs items={tabs} activeKey={tab} onChange={setTab} />
      </RevealView>

      <RevealView delay={60} style={styles.list}>
        {tab === 'posts' ? renderPosts() : renderArticles()}
      </RevealView>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  tabsWrap: {
    marginBottom: 14,
  },
  list: {
    gap: 12,
  },
  card: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 13.5,
    fontFamily: Fonts.sansBold,
  },
  articleIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorName: {
    fontSize: 14,
    fontFamily: Fonts.sansBold,
  },
  articleTitle: {
    fontSize: 14.5,
    fontFamily: Fonts.sansBold,
    lineHeight: 20,
  },
  timeText: {
    fontSize: 11.5,
    fontFamily: Fonts.sansRegular,
    marginTop: 2,
  },
  catPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  catPillText: {
    fontSize: 10.5,
    fontFamily: Fonts.sansBold,
  },
  cardBody: {
    fontSize: 13.5,
    fontFamily: Fonts.sansRegular,
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    fontFamily: Fonts.sansSemiBold,
  },
});
