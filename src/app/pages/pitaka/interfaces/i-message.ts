interface IMessage {
  kind: 'ok' | 'error' | 'conflict';
  text: string;
}
