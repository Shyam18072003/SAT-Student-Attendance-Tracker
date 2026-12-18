import React, { useState, useContext, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppContext } from '../context/AppContext';
import { COLORS, SPACING, SIZES } from '../theme/theme';

export default function MiniGamesScreen() {
  const { gameScores, incrementScore } = useContext(AppContext);
  const [board, setBoard] = useState(Array(9).fill(null));
  const [isXNext, setIsXNext] = useState(true);
  const [winner, setWinner] = useState(null);
  const [winningLine, setWinningLine] = useState([]);

  const winningLines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8], // Rows
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8], // Columns
    [0, 4, 8],
    [2, 4, 6], // Diagonals
  ];

  // Core Tic-Tac-Toe Game Logic
  const handleCellPress = (index) => {
    // Return if cell is filled or there is already a winner
    if (board[index] || winner) return;

    const newBoard = [...board];
    const currentPlayer = isXNext ? 'X' : 'O';
    newBoard[index] = currentPlayer;
    setBoard(newBoard);

    // Check for a winner with the new board
    const checkResult = checkWinner(newBoard);

    if (checkResult) {
      setWinner(checkResult.player);
      setWinningLine(checkResult.line);
      incrementScore(checkResult.player);
    } else if (newBoard.every((cell) => cell !== null)) {
      // It's a draw
      setWinner('draw');
      incrementScore('draw');
    } else {
      // Continue game
      setIsXNext(!isXNext);
    }
  };

  const checkWinner = (squares) => {
    for (let i = 0; i < winningLines.length; i++) {
      const [a, b, c] = winningLines[i];
      if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
        return { player: squares[a], line: [a, b, c] };
      }
    }
    return null;
  };

  const resetBoard = () => {
    setBoard(Array(9).fill(null));
    setIsXNext(true);
    setWinner(null);
    setWinningLine([]);
  };

  const handleResetScoreboard = () => {
    Alert.alert(
      'Reset Scoreboard',
      'Are you sure you want to clear the entire win/loss score record?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', onPress: () => incrementScore('reset_all') },
      ]
    );
  };

  const renderCell = (index) => {
    const value = board[index];
    const isWinningCell = winningLine.includes(index);

    let textStyle = styles.cellText;
    if (value === 'X') textStyle = [styles.cellText, styles.textX];
    if (value === 'O') textStyle = [styles.cellText, styles.textO];

    return (
      <TouchableOpacity
        key={index}
        style={[
          styles.cell,
          isWinningCell && styles.winningCell,
        ]}
        onPress={() => handleCellPress(index)}
        activeOpacity={0.7}
      >
        <Text style={textStyle}>{value}</Text>
      </TouchableOpacity>
    );
  };

  // Determine Turn/Winner banner text and color
  let statusText = `${isXNext ? 'X' : 'O'}'s turn`;
  let statusColor = COLORS.textPrimary;

  if (winner) {
    if (winner === 'draw') {
      statusText = "It's a draw!";
      statusColor = COLORS.textSecondary;
    } else {
      statusText = `${winner} wins!`;
      statusColor = winner === 'X' ? COLORS.primary : '#F59E0B';
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      {/* Scoreboard Card */}
      <View style={styles.scoreboard}>
        <View style={styles.scoreItem}>
          <Text style={[styles.scoreLabel, styles.textX]}>Player X</Text>
          <Text style={styles.scoreValue}>{gameScores.playerX}</Text>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.scoreItem}>
          <Text style={[styles.scoreLabel, { color: COLORS.textPrimary }]}>Draws</Text>
          <Text style={styles.scoreValue}>{gameScores.draws}</Text>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.scoreItem}>
          <Text style={[styles.scoreLabel, styles.textO]}>Player O</Text>
          <Text style={styles.scoreValue}>{gameScores.playerO}</Text>
        </View>
      </View>

      {/* Clear scoreboard helper */}
      <TouchableOpacity style={styles.resetScoreTextBtn} onPress={handleResetScoreboard} activeOpacity={0.7}>
        <Text style={styles.resetScoreText}>Reset Scoreboard History</Text>
      </TouchableOpacity>

      {/* Turn Status Indicator */}
      <View style={styles.statusContainer}>
        <Text style={[styles.statusText, { color: statusColor }]}>{statusText}</Text>
      </View>

      {/* Grid Container */}
      <View style={styles.gridContainer}>
        <View style={styles.gridRow}>
          {renderCell(0)}
          {renderCell(1)}
          {renderCell(2)}
        </View>
        <View style={styles.gridRow}>
          {renderCell(3)}
          {renderCell(4)}
          {renderCell(5)}
        </View>
        <View style={styles.gridRow}>
          {renderCell(6)}
          {renderCell(7)}
          {renderCell(8)}
        </View>
      </View>

      {/* Reset Board Button */}
      <TouchableOpacity style={styles.resetButton} onPress={resetBoard} activeOpacity={0.8}>
        <Text style={styles.resetButtonText}>Reset</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.md,
    alignItems: 'center',
    paddingBottom: Platform.OS === 'ios' ? 120 : 100, // Clear the bottom tab navigation bar
  },
  scoreboard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: SIZES.radiusLg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
    borderWidth: 1,
    borderColor: COLORS.divider,
    marginTop: SPACING.sm,
  },
  scoreItem: {
    alignItems: 'center',
    flex: 1,
  },
  scoreLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  scoreValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  verticalDivider: {
    width: 1,
    height: 40,
    backgroundColor: COLORS.divider,
  },
  resetScoreTextBtn: {
    marginTop: SPACING.sm,
    padding: 6,
  },
  resetScoreText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textDecorationLine: 'underline',
  },
  statusContainer: {
    marginVertical: SPACING.md,
  },
  statusText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  gridContainer: {
    backgroundColor: 'rgba(0,0,0,0.02)',
    padding: SPACING.xs,
    borderRadius: 24,
    width: 320,
    height: 320,
    justifyContent: 'space-between',
    marginBottom: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flex: 1,
    marginVertical: 2,
  },
  cell: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: COLORS.cardBg,
    borderRadius: SIZES.radiusMd,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 3,
    // Soft shadow for cell cards
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  winningCell: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
    borderWidth: 2,
  },
  cellText: {
    fontSize: 36,
    fontWeight: 'bold',
  },
  textX: {
    color: COLORS.primary,
  },
  textO: {
    color: '#F59E0B',
  },
  resetButton: {
    backgroundColor: COLORS.primary,
    height: 50,
    borderRadius: 25,
    width: '85%',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  resetButtonText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 16,
  },
});
