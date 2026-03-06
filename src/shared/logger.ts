import pc from 'picocolors';

export const log = {
  info(msg: string): void {
    console.log(msg);
  },

  warn(msg: string): void {
    console.warn(`${pc.yellow('warning:')} ${msg}`);
  },

  error(msg: string): void {
    console.error(`${pc.red('error:')} ${msg}`);
  },

  debug(msg: string): void {
    if (process.env['DEBUG']) {
      console.debug(`${pc.gray('debug:')} ${msg}`);
    }
  },

  step(msg: string): void {
    console.log(`${pc.cyan('>')} ${msg}`);
  },
};
