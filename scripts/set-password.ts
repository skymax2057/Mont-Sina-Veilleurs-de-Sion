import readline from "node:readline";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";

const DEFAULT_EMAIL = "mbouloumaxyoanr.2@gmail.com";

function askHidden(query: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout }) as unknown as {
      output: NodeJS.WriteStream;
      question: (q: string, cb: (a: string) => void) => void;
      close: () => void;
      _writeToOutput: (s: string) => void;
    };
    // Masque la saisie : chaque caractère tapé affiche « * ».
    rl._writeToOutput = function (s: string) {
      rl.output.write(s.includes(query) ? query : "*");
    };
    rl.question(query, (answer) => {
      rl.output.write("\n");
      rl.close();
      resolve(answer);
    });
  });
}

async function main() {
  const email = process.argv[2] ?? DEFAULT_EMAIL;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`Aucun compte pour ${email}`);
    process.exit(1);
  }

  const password = await askHidden(`Nouveau mot de passe pour ${email} (min. 10 caractères) : `);
  if (password.length < 10) {
    console.error("Mot de passe trop court (10 caractères minimum).");
    process.exit(1);
  }
  const confirm = await askHidden("Confirmation : ");
  if (password !== confirm) {
    console.error("Les mots de passe ne correspondent pas.");
    process.exit(1);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(password, 12) },
  });
  console.log(`Mot de passe mis à jour pour ${email}.`);
  await prisma.$disconnect();
}

main();
