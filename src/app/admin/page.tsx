
'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getDoc, doc } from 'firebase/firestore';
import { useFirebase, useUser, useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Loader2, Shield, LogOut } from 'lucide-react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { useToast } from '@/hooks/use-toast';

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
  } | null;
  players: MatchHistoryPlayer[];
  winnerName: string;
  totalRounds: number;
}

function AdminPanel() {
  const [matches, setMatches] = useState<MatchHistory[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  
  const { firestore } = useFirebase();
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    // Permitimos que qualquer usuário autenticado (como o Mateus) tente carregar os dados
    // As regras de segurança do Firestore (firestore.rules) farão o controle final
    if (user && firestore) {
      const fetchMatches = async () => {
        setIsLoadingData(true);
        // O caminho do documento agregado que criamos anteriormente
        const historyRef = doc(firestore, 'aggregates', 'matchHistory');

        try {
          const docSnap = await getDoc(historyRef);
          
          if (docSnap.exists()) {
            const historyData = docSnap.data();
            const matchesData = Object.entries(historyData).map(([id, match]) => ({
              id,
              ...(match as Omit<MatchHistory, 'id'>),
            })) as MatchHistory[];
            
            matchesData.sort((a, b) => (b.endTime?.seconds || 0) - (a.endTime?.seconds || 0));
            setMatches(matchesData);
          } else {
            setMatches([]);
          }
        } catch (error: any) {
            if (error.code === 'permission-denied') {
              const contextualError = new FirestorePermissionError({
                operation: 'get',
                path: 'aggregates/matchHistory',
              });
              errorEmitter.emit('permission-error', contextualError);
            } else {
               toast({
                    title: 'Erro no Firestore',
                    description: `Ocorreu um erro inesperado ao buscar os dados: ${error.message}`,
                    variant: 'destructive',
                });
            }
        } finally {
            setIsLoadingData(false);
        }
      };

      fetchMatches();
    }
  }, [user, firestore, toast]);
  
  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push('/');
      toast({ title: 'Sessão encerrada.' });
    } catch (error) {
      toast({ title: 'Erro ao sair', variant: 'destructive' });
    }
  };

  if (isUserLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Verificando acesso...</span>
      </div>
    );
  }

  // Se o usuário não estiver logado, mostramos a tela de bloqueio
  if (!user) {
     return (
      <div className="flex h-screen w-full items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 font-headline text-2xl">
                    <Shield className="h-6 w-6"/> Acesso Restrito
                </CardTitle>
                <CardDescription>Você precisa estar autenticado para acessar esta área.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Button type="button" className="w-full mt-4" onClick={() => router.push('/')}>
                    Voltar para o início e entrar
                </Button>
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

      {isLoadingData ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : matches.length === 0 ? (
         <div className="text-center py-16">
            <p className="text-muted-foreground">Nenhuma partida finalizada encontrada no agregador.</p>
            <p className="text-sm text-muted-foreground">Termine uma partida online para ver os resultados aqui.</p>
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
                      {match.endTime ? format(new Date(match.endTime.seconds * 1000), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }) : "Data indisponível"}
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
