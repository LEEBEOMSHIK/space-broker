using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using OriginOrbit;
using System.IO;
using UnityEditor.Build.Reporting;

public static class SliceBuild
{
    const string ScenePath="Assets/Slo.unity";
    public static void Build()=>Make(false);
    public static void Verify()=>Make(true);
    public static void Both(){Make(true);Make(false);}
    static void Make(bool qa)
    {
        OrbitCatalog.Read(Resources.Load<TextAsset>("OrbitCatalog"));
        if(!File.Exists(ScenePath)){
            var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
            new GameObject("원점 궤도",typeof(BrokerGame));
            EditorSceneManager.SaveScene(scene,ScenePath);
        }
        EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene(ScenePath,true)};
        PlayerSettings.companyName="OriginOrbit";
        PlayerSettings.productName="Space Broker";
        PlayerSettings.fullScreenMode=FullScreenMode.Windowed;
        PlayerSettings.defaultScreenWidth=1280;
        PlayerSettings.defaultScreenHeight=720;
        PlayerSettings.resizableWindow=true;
        PlayerSettings.runInBackground=false;
        PlayerSettings.SetScriptingBackend(UnityEditor.Build.NamedBuildTarget.Standalone,ScriptingImplementation.Mono2x);
        AssetDatabase.SaveAssets();
        var result=BuildPipeline.BuildPlayer(new BuildPlayerOptions{
            target=BuildTarget.StandaloneWindows64, scenes=new[]{ScenePath},
            locationPathName=qa?"Build/QA/Check.exe":"Build/Windows/SpaceBroker.exe",
            extraScriptingDefines=qa?new[]{"SLICE_QA"}:new string[0],
            options=BuildOptions.None
        });
        if(result.summary.result!=BuildResult.Succeeded)throw new System.Exception(result.summary.result.ToString());
    }
}
