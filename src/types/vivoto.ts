export type EditType = 'DEL_OBJ' | 'DEL_RECT' | 'SUPER_RESOL';

export type MediaType = 'video' | 'image';

export interface UserInfo {
  email: string;
  userName: string;
  avatarUrl: string;
}

export interface ResultFileItem {
  id: string;
  objectPid: string;
  title: string;
  createdDate: number;
  fileType: MediaType;
  reqEditType: EditType;
  url: string;
  thumbnailUrl: string;
  originalUrl?: string;
  maskUrl?: string;
  frameTimeSec?: number;
  trimRange?: [number, number];
}

export interface Point {
  x: number;
  y: number;
}

export interface Stroke {
  points: Point[];
  lineWidth: number;
}

export interface TrimCutMarker {
  id: string;
  timeMs: number;
  ratio: number;
}

export type AppView =
  | { name: 'main' }
  | { name: 'photo-edit'; photoUrl: string; fileName: string }
  | { name: 'video-edit'; videoUrl: string; fileName: string }
  | { name: 'storage' }
  | { name: 'photo-detail'; item: ResultFileItem }
  | { name: 'video-detail'; item: ResultFileItem }
  | { name: 'success'; mediaType: MediaType };
