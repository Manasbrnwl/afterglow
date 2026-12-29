package expo.modules.afterglowmediasessions

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.media.MediaMetadata
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Reads the "now playing" media session of other apps (Spotify, YouTube
 * Music, ...) through Android's public MediaSession API and forwards play,
 * pause, skip and seek. Requires the user to grant Notification Access.
 */
class AfterglowMediaSessionsModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val mainHandler = Handler(Looper.getMainLooper())
  private var manager: MediaSessionManager? = null
  private var controller: MediaController? = null
  private var listening = false

  private val listenerComponent: ComponentName
    get() = ComponentName(context, AfterglowNotificationListener::class.java)

  private val sessionsListener =
    MediaSessionManager.OnActiveSessionsChangedListener { sessions -> attach(pick(sessions)) }

  private val controllerCallback = object : MediaController.Callback() {
    override fun onPlaybackStateChanged(state: PlaybackState?) = emit()
    override fun onMetadataChanged(metadata: MediaMetadata?) = emit()
    override fun onSessionDestroyed() {
      attach(pick(currentSessions()))
    }
  }

  override fun definition() = ModuleDefinition {
    Name("AfterglowMediaSessions")

    Events("onChange")

    Function("hasAccess") { hasAccess() }

    Function("openAccessSettings") {
      val intent =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
          Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS)
            .putExtra(
              Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME,
              listenerComponent.flattenToString(),
            )
        } else {
          Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
        }
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      try {
        context.startActivity(intent)
      } catch (_: Exception) {
        context.startActivity(
          Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        )
      }
    }

    /** Starts listening; returns the current snapshot (or null). */
    Function("start") {
      if (!hasAccess()) return@Function null
      mainHandler.post { startListening() }
      snapshot(pick(currentSessions()))
    }

    Function("stop") { mainHandler.post { stopListening() } }

    Function("getSnapshot") { snapshot(controller ?: pick(currentSessions())) }

    AsyncFunction("play") { controller?.transportControls?.play() }
    AsyncFunction("pause") { controller?.transportControls?.pause() }
    AsyncFunction("next") { controller?.transportControls?.skipToNext() }
    AsyncFunction("previous") { controller?.transportControls?.skipToPrevious() }
    AsyncFunction("seekTo") { positionMs: Double ->
      controller?.transportControls?.seekTo(positionMs.toLong())
    }

    OnDestroy { mainHandler.post { stopListening() } }
  }

  private fun hasAccess(): Boolean {
    val enabled = Settings.Secure.getString(context.contentResolver, "enabled_notification_listeners")
      ?: return false
    val me = listenerComponent
    return enabled.split(":").any { entry ->
      ComponentName.unflattenFromString(entry)?.let { it.packageName == me.packageName } == true
    }
  }

  private fun sessionManager(): MediaSessionManager? {
    if (manager == null) {
      manager = context.getSystemService(Context.MEDIA_SESSION_SERVICE) as? MediaSessionManager
    }
    return manager
  }

  private fun currentSessions(): List<MediaController> =
    try {
      sessionManager()?.getActiveSessions(listenerComponent) ?: emptyList()
    } catch (_: SecurityException) {
      emptyList()
    }

  /** Prefer a session that is playing; ignore our own (local playback). */
  private fun pick(sessions: List<MediaController>?): MediaController? {
    val others = sessions.orEmpty().filter { it.packageName != context.packageName }
    return others.firstOrNull { it.playbackState?.state == PlaybackState.STATE_PLAYING }
      ?: others.firstOrNull()
  }

  private fun startListening() {
    if (listening || !hasAccess()) return
    try {
      sessionManager()?.addOnActiveSessionsChangedListener(sessionsListener, listenerComponent, mainHandler)
      listening = true
    } catch (_: SecurityException) {
      return
    }
    attach(pick(currentSessions()))
  }

  private fun stopListening() {
    if (!listening) return
    try {
      sessionManager()?.removeOnActiveSessionsChangedListener(sessionsListener)
    } catch (_: Exception) {}
    controller?.unregisterCallback(controllerCallback)
    controller = null
    listening = false
  }

  private fun attach(next: MediaController?) {
    if (next?.sessionToken == controller?.sessionToken) {
      emit()
      return
    }
    controller?.unregisterCallback(controllerCallback)
    controller = next
    next?.registerCallback(controllerCallback, mainHandler)
    emit()
  }

  private fun emit() {
    sendEvent("onChange", mapOf("snapshot" to snapshot(controller)))
  }

  private fun snapshot(c: MediaController?): Map<String, Any?>? {
    if (c == null) return null
    val meta = c.metadata
    val state = c.playbackState
    val now = SystemClock.elapsedRealtime()
    val speed = state?.playbackSpeed?.takeIf { it > 0f } ?: 1f
    val raw = state?.position ?: 0L
    val position =
      if (state?.state == PlaybackState.STATE_PLAYING && state.lastPositionUpdateTime > 0) {
        raw + ((now - state.lastPositionUpdateTime) * speed).toLong()
      } else {
        raw
      }
    val actions = state?.actions ?: 0L
    fun has(flag: Long) = actions and flag != 0L

    return mapOf(
      "packageName" to c.packageName,
      "title" to (meta?.getString(MediaMetadata.METADATA_KEY_TITLE)
        ?: meta?.getString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE)),
      "artist" to (meta?.getString(MediaMetadata.METADATA_KEY_ARTIST)
        ?: meta?.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST)),
      "album" to meta?.getString(MediaMetadata.METADATA_KEY_ALBUM),
      "durationMs" to (meta?.getLong(MediaMetadata.METADATA_KEY_DURATION)?.takeIf { it > 0 }?.toDouble()),
      "state" to when (state?.state) {
        PlaybackState.STATE_PLAYING -> "playing"
        PlaybackState.STATE_BUFFERING, PlaybackState.STATE_CONNECTING -> "buffering"
        PlaybackState.STATE_PAUSED -> "paused"
        else -> "stopped"
      },
      "positionMs" to position.coerceAtLeast(0L).toDouble(),
      "rate" to speed.toDouble(),
      "canPlayPause" to (has(PlaybackState.ACTION_PLAY_PAUSE) || has(PlaybackState.ACTION_PLAY) || has(PlaybackState.ACTION_PAUSE)),
      "canNext" to has(PlaybackState.ACTION_SKIP_TO_NEXT),
      "canPrevious" to has(PlaybackState.ACTION_SKIP_TO_PREVIOUS),
      "canSeek" to has(PlaybackState.ACTION_SEEK_TO),
    )
  }
}
