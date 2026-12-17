import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../hooks/use-theme';
import { styles } from './styles';

type VideoProps = {
  source: string;
};

const VideoPlayer = ({ source, tintColor }: { source: string; tintColor: string }) => {
  const player = useVideoPlayer(source);
  const { isPlaying } = useEvent(player, 'playingChange', {
    isPlaying: player.playing,
  });
  const { status, error } = useEvent(player, 'statusChange', {
    status: player.status,
  });

  useEffect(() => {
    if (status === 'error') console.error('Unable to play video:', error);
  }, [error, status]);

  return (
    <>
      <View style={styles.player}>
        <VideoView
          style={styles.video}
          player={player}
          fullscreenOptions={{ enable: true }}
          allowsPictureInPicture
        />
        {status === 'error' ? (
          <View accessibilityRole="alert" style={styles.message}>
            <Text style={styles.errorText}>
              Unable to play this video. Please check the link and try again.
            </Text>
          </View>
        ) : status !== 'readyToPlay' ? (
          <ActivityIndicator
            style={styles.loading}
            size="large"
            color={tintColor}
          />
        ) : null}
      </View>
      {/* <View style={styles.controls}>
        <Button
          title={isPlaying ? 'Pause' : 'Play'}
          color={tintColor}
          onPress={() => {
            if (isPlaying) player.pause();
            else player.play();
          }}
        />
      </View> */}
    </>
  );
};

export const Video = ({ source }: VideoProps) => {
  const theme = useTheme();

  return (
    <SafeAreaView
      style={[styles.page, { backgroundColor: theme.background }]}
      edges={['top', 'bottom']}
    >
      <View style={styles.viewer}>
        {source ? (
          <VideoPlayer source={source} tintColor={theme.button} />
        ) : (
          <View accessibilityRole="alert" style={styles.message}>
            <Text style={[styles.errorText, { color: theme.buttonDanger }]}>
              A video URL is required.
            </Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

export default Video;


/*
use like:

<C.Buttons.Secondary
          label="Test Video"
          onPress={() =>
            router.push({ pathname: '/Video', params: { url: 'https://lorem.video/720p' } })
          }
        />
 */