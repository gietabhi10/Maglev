package com.maglev.engine.storage

import android.content.Context
import android.net.Uri
import android.provider.DocumentsContract
import android.system.ErrnoException
import android.system.Os
import android.system.OsConstants
import android.system.StructStat
import java.io.File

/**
 * The document-provider side of taking over another app's files. Android 11 and later let Maglev see such a file by
 * path but not open it; through a folder the person allowed in Android's picker, the provider opens and deletes it in
 * its own process. The copy, the checks and the rename happen in the engine; this only opens and deletes.
 */
object Takeover {
    /** True when the folder behind [treeUri] is [path] or holds it. */
    fun covers(treeUri: Uri, path: String): Boolean {
        val root = SafStorageManager.treeToPosixPath(treeUri)?.trimEnd('/') ?: return false
        val p = path.trimEnd('/')
        return p == root || p.startsWith("$root/")
    }

    /** A folder Maglev may read and write that holds [path] (a folder picked in Settings or an earlier Continue), or null. */
    fun grantFor(context: Context, path: String): Uri? =
        context.contentResolver.persistedUriPermissions
            .filter { it.isReadPermission && it.isWritePermission && covers(it.uri, path) }
            .map { it.uri }
            .firstOrNull()

    /**
     * Where the picker opens: the default download folder when [path] is inside it, so one grant covers every later
     * case there and no picker is needed again; otherwise the torrent's own folder.
     */
    fun pickAt(defaultDir: File, path: String): String {
        val root = defaultDir.absolutePath.trimEnd('/')
        return if (path == root || path.startsWith("$root/")) root else path
    }

    /** The document for [path] inside the allowed folder [treeUri]. */
    private fun documentIn(treeUri: Uri, path: String): Uri? {
        val single = SafStorageManager.documentUriForPath(path) ?: return null
        return try {
            DocumentsContract.buildDocumentUriUsingTree(treeUri, DocumentsContract.getDocumentId(single))
        } catch (_: Exception) {
            null
        }
    }

    /**
     * What the engine calls during a take-over, on the same thread as the native call. [open] hands over a read-only
     * descriptor the engine then owns; [delete] removes the original once its copy is complete and checked.
     * A null [treeUri] (the grant is gone) opens and deletes nothing, so the engine stops with "No access".
     */
    class Io(private val context: Context, private val treeUri: Uri?) {
        fun open(path: String): Int {
            val tree = treeUri ?: return -1
            val uri = documentIn(tree, path) ?: return -1
            return try {
                context.contentResolver.openFileDescriptor(uri, "r")?.detachFd() ?: -1
            } catch (_: Exception) {
                -1
            }
        }

        fun delete(path: String): Boolean {
            val tree = treeUri ?: return false
            val uri = documentIn(tree, path) ?: return false
            return try {
                DocumentsContract.deleteDocument(context.contentResolver, uri)
            } catch (_: java.io.FileNotFoundException) {
                true
            } catch (_: Exception) {
                false
            }
        }
    }

    /**
     * Replace for another app's files that matched nothing: they are deleted through the allowed folder first, because
     * the engine can't delete them by path. Maglev's own files are left for the engine. False when one couldn't go.
     */
    fun deleteForeign(context: Context, paths: List<String>): Boolean {
        val targets = LinkedHashMap<Uri, Pair<String, StructStat>>()
        for (path in paths) {
            val stat = try {
                Os.lstat(path)
            } catch (e: ErrnoException) {
                if (e.errno == OsConstants.ENOENT) continue
                return false
            }
            // A directory can take the place of a mismatched file before the choice is answered.
            if (!OsConstants.S_ISREG(stat.st_mode)) return false
            if (canWrite(path)) continue
            val tree = grantFor(context, path) ?: return false
            val uri = documentIn(tree, path) ?: return false
            targets[uri] = path to stat
        }
        for ((uri, target) in targets) {
            val (path, before) = target
            val now = try {
                Os.lstat(path)
            } catch (_: ErrnoException) {
                return false
            }
            if (!OsConstants.S_ISREG(now.st_mode) || now.st_dev != before.st_dev || now.st_ino != before.st_ino) return false
            if (!SafStorageManager.deleteDocument(context, uri)) return false
        }
        return true
    }

    /** Check write access without creating a new file if the old one has disappeared. */
    private fun canWrite(path: String): Boolean = try {
        Os.close(Os.open(path, OsConstants.O_WRONLY or OsConstants.O_NOFOLLOW or OsConstants.O_NONBLOCK, 0))
        true
    } catch (_: ErrnoException) {
        false
    }
}
