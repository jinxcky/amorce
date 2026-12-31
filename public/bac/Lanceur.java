public class Lanceur {
    public static void main(String[] a) {
        Scanner.entree = a[0];
        try { Main.main(new String[0]); System.out.flush(); }
        catch (Throwable t) { System.out.flush(); System.err.println("@@" + (Scanner.manque ? "attend" : t.getClass().getName()) + "@" + t.getMessage()); }
    }
}
