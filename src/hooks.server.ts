import { env } from '$env/dynamic/private';
import { SvelteKitAuth } from '@auth/sveltekit';
import GitHub from '@auth/core/providers/github';

type GitHubProfile = {
	id?: string | number;
	avatar_url?: string;
	picture?: string;
};

export const handle = SvelteKitAuth({
	providers: [
		// @ts-ignore Auth.js provider typing mismatch with SvelteKitAuth
		GitHub({
			clientId: env.GITHUB_ID,
			clientSecret: env.GITHUB_SECRET
		})
	],
	callbacks: {
		async jwt({ token, profile }) {
			const githubProfile = profile as GitHubProfile | undefined;
			if (githubProfile?.id) {
				token.id = `${githubProfile.id}`;
				token.image = githubProfile.avatar_url ?? githubProfile.picture ?? token.image;
			}
			return token;
		},
		async session({ session, token }) {
			if (session.user && typeof token.id === 'string') {
				session.user.id = token.id;
			}
			return session;
		}
	},
	pages: {
		signIn: '/sign-in'
	}
});
