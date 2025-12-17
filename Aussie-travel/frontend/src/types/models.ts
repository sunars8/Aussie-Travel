export interface Destination {
  id: string;
  title: string;
  location: string;
  summary: string;
  description: string;
  imageUrl: string;
  category: string;
}

export interface Comment {
  commentId: string;
  destinationId: string;
  authorName: string;
  text: string;
  createdAt: string;
}
