export interface User {
  id: string;
  name: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Track {
  _id: string;
  title: string;
  originalName: string;
  mimeType: string;
  size: number;
  owner: string;
  createdAt: string;
}

export interface TrackPage {
  items: Track[];
  page: number;
  limit: number;
  total: number;
  pages: number;
}
