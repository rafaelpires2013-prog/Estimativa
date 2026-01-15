
'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getFirestore, collection, getDocs, orderBy, query } from 'firebase/firestore';
import { useFirebase, useUser, useAuth } from '@/firebase';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Loader2, Shield, LogOut } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { useToast } from '@/hooks/use-toast';

const ADMIN_UID = "ZAFyP5o20rXb34R4z4aWqR2dKy92";
const ADMIN_EMAIL = "admin@estimator.com";
const ADMIN_PASSWORD = "admin123456";

interface MatchHistoryPlayer {
  name: string;
  score: number;
}

interface MatchHistory {
  id: string;
  gameRoomId: string;
  endTime: {
    seconds: number;
    nanoseconds: number;
  };
  players: MatchHistoryPlayer[];
  winnerName: string;
  totalRounds: number;
}

function AdminPanel() {
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [matches, setMatches] = useState<MatchHistory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loginError, setLoginError] = useState<string | null>(null);
  
  const { firestore } = useFirebase();
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const router = useRouter();

  const isAdmin = user?.uid === ADMIN_UID;

  useEffect(() => {
    if (isUserLoading) {
      setIsLoading(true);
      return;
    }
    if (isAdmin && firestore) {
      const fetchMatches = () => {
        setIsLoading(true);
        const matchesCollection = collection(firestore, 'matchHistory');
        const q = query(matchesCollection, orderBy('endTime', 'desc'));
        
        getDocs(q).then(querySnapshot => {
          const matchesData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MatchHistory));
          setMatches(matchesData);
          setIsLoading(false);
        }).catch(error => {
            const contextualError = new FirestorePermissionError({
              operation: 'list',
              path: 'matchHistory',
            });
            errorEmitter.emit('permission-error', contextualError);
            setIsLoading(false);
        });
      };

      fetchMatches();
    } else {
        setIsLoading(false);
    }
  }, [isAdmin, firestore, isUserLoading]);
  
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoading(true);
    try {
        await signInWithEmailAndPassword(auth, ADMIN_EMAIL, password);
        // onAuthStateChanged will handle the rest
    } catch (error) {
        setLoginError("Senha incorreta ou erro de autenticação.");
        console.error("Admin login failed:", error);
    } finally {
        setIsLoading(false);
    }
  }

  const handleLogout = async () => {
    try {
      await signOut(auth);
      // onAuthStateChanged will trigger a re-render
      toast({ title: 'Logout efetuado com sucesso.' });
    } catch (error) {
      toast({ title: 'Erro ao sair', variant: 'destructive' });
    }
  };


  if (isUserLoading || isLoading && !user) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
     return (
      <div className="flex h-screen w-full items-center justify-center bg-background p-4">
        <Card className="w-full max-w-sm">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 font-headline text-2xl">
                    <Shield className="h-6 w-6"/> Acesso Restrito
                </CardTitle>
                <CardDescription>Esta página é exclusiva para administradores.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleLogin} className="space-y-4">
                    <Input
                        type="email"
                        value={ADMIN_EMAIL}
                        readOnly
                        className="bg-muted"
                    />
                    <Input 
                        type="password"
                        placeholder="Digite a senha de administrador"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                     {loginError && <p className="text-sm text-destructive">{loginError}</p>}
                    <Button type="submit" className="w-full" disabled={isLoading}>
                         {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Entrar'}
                    </Button>
                     <Button type="button" variant="outline" className="w-full mt-2" onClick={() => router.push('/')}>
                        Voltar para o início
                    </Button>
                </form>
            </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <main className="container mx-auto p-4 sm:p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="font-headline text-3xl font-bold">Histórico de Partidas</h1>
        <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => router.push('/')}>Voltar ao Jogo</Button>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
                <LogOut className="h-5 w-5" />
            </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : matches.length === 0 ? (
         <div className="text-center py-16">
            <p className="text-muted-foreground">Nenhuma partida online foi finalizada ainda.</p>
            <p className="text-sm text-muted-foreground">Jogue uma partida online até o fim para ver o histórico aqui.</p>
         </div>
      ) : (
        <Accordion type="single" collapsible className="w-full">
          {matches.map((match) => (
            <AccordionItem value={match.id} key={match.id}>
              <AccordionTrigger>
                <div className="flex justify-between items-center w-full pr-4">
                  <div className="text-left">
                    <p className="font-semibold">Sala: {match.gameRoomId}</p>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(match.endTime.seconds * 1000), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                    </p>
                  </div>
                  <Badge>Vencedor: {match.winnerName}</Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Jogador</TableHead>
                      <TableHead className="text-right">Pontuação Final</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {match.players.sort((a, b) => b.score - a.score).map((player, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{player.name}</TableCell>
                        <TableCell className="text-right">{player.score}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
    </main>
  );
}


export default function AdminPage() {
    return (
        <Suspense fallback={<div className="flex h-screen w-full items-center justify-center bg-background"><Loader2 className="h-8 w-8 animate-spin" /></div>}>
            <AdminPanel />
        </Suspense>
    );
}
