import { execFileSync } from 'node:child_process'

export const versionFiles = ['package.json', 'package-lock.json']

export function readVersion(read) {
  return JSON.parse(read('package.json')).version
}

export function writeVersion(version) {
  execFileSync('npm', ['version', '--no-git-tag-version', '--ignore-scripts', version])
}
