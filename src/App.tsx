import { useState } from 'react';
import { AppView, ResultFileItem, UserInfo } from './types/vivoto';
import {
  deleteResultItem,
  getSavedUser,
  loadStoredResults,
  loginUser,
  logoutUser,
  saveResultItem,
} from './services/storageService';
import { MainHomeView } from './components/MainHomeView';
import { LoginModal } from './components/LoginModal';
import { PhotoEditorView } from './components/PhotoEditorView';
import { VideoEditorView } from './components/VideoEditorView';
import { StorageGalleryView } from './components/StorageGalleryView';
import { PhotoDetailView } from './components/PhotoDetailView';
import { VideoDetailView } from './components/VideoDetailView';
import { SuccessSendView } from './components/SuccessSendView';

export function App() {
  const [user, setUser] = useState<UserInfo | null>(() => getSavedUser());
  const [results, setResults] = useState<ResultFileItem[]>(() => loadStoredResults());
  const [view, setView] = useState<AppView>({ name: 'main' });
  const [loginOpen, setLoginOpen] = useState(false);

  const handleLogin = (email: string, password: string) => {
    const loggedIn = loginUser(email, password);
    if (loggedIn) {
      setUser(loggedIn);
      setResults(loadStoredResults());
      setLoginOpen(false);
    }
  };

  const handleLogout = () => {
    logoutUser();
    setUser(null);
  };

  const handleSaveResult = (item: ResultFileItem) => {
    const updated = saveResultItem(item);
    setResults(updated);
    setView({ name: 'success', mediaType: item.fileType });
  };

  const handleDeleteResult = (id: string) => {
    const updated = deleteResultItem(id);
    setResults(updated);
  };

  const openDetail = (item: ResultFileItem) => {
    if (item.fileType === 'video') {
      setView({ name: 'video-detail', item });
    } else {
      setView({ name: 'photo-detail', item });
    }
  };

  const handleOpenMoreStorage = () => {
    if (!user) {
      setLoginOpen(true);
      return;
    }
    setView({ name: 'storage' });
  };

  return (
    <>
      {view.name === 'main' && (
        <MainHomeView
          user={user}
          recentResults={results.slice(0, 6)}
          onOpenLogin={() => setLoginOpen(true)}
          onSelectVideo={(videoUrl, fileName) =>
            setView({ name: 'video-edit', videoUrl, fileName })
          }
          onSelectPhoto={(photoUrl, fileName) =>
            setView({ name: 'photo-edit', photoUrl, fileName })
          }
          onOpenMoreStorage={handleOpenMoreStorage}
          onOpenDetail={openDetail}
        />
      )}

      {view.name === 'photo-edit' && (
        <PhotoEditorView
          photoUrl={view.photoUrl}
          fileName={view.fileName}
          user={user}
          onRequireLogin={() => setLoginOpen(true)}
          onBack={() => setView({ name: 'main' })}
          onSaveComplete={handleSaveResult}
        />
      )}

      {view.name === 'video-edit' && (
        <VideoEditorView
          videoUrl={view.videoUrl}
          fileName={view.fileName}
          user={user}
          onRequireLogin={() => setLoginOpen(true)}
          onBack={() => setView({ name: 'main' })}
          onSaveComplete={handleSaveResult}
        />
      )}

      {view.name === 'storage' && (
        <StorageGalleryView
          items={results}
          onBack={() => setView({ name: 'main' })}
          onSelectItem={openDetail}
          onDeleteItem={handleDeleteResult}
        />
      )}

      {view.name === 'photo-detail' && (
        <PhotoDetailView
          item={view.item}
          onBack={() => setView({ name: 'storage' })}
        />
      )}

      {view.name === 'video-detail' && (
        <VideoDetailView
          item={view.item}
          onBack={() => setView({ name: 'storage' })}
        />
      )}

      {view.name === 'success' && (
        <SuccessSendView
          mediaType={view.mediaType}
          onGoStorage={() => setView({ name: 'storage' })}
          onGoHome={() => setView({ name: 'main' })}
        />
      )}

      <LoginModal
        isOpen={loginOpen}
        currentUser={user}
        onClose={() => setLoginOpen(false)}
        onLogin={handleLogin}
        onLogout={handleLogout}
      />
    </>
  );
}

export default App;
